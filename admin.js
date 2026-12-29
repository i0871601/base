let notificationCheckbox = null;
let notificationText = null;

function status (error, message, elCheckbox, elInput) {
  console.log(error, message, elCheckbox, elInput, notificationCheckbox, notificationText);
  if (!error) return;

  notificationCheckbox.checked = true;
  notificationText.textContent = message;
  console.log(4);

  setTimeout(() => {
    notificationCheckbox.checked = false;
    setTimeout(() => {
      notificationText.textContent = '';
    }, 1000);
  }, 2000);
}

function resetInput_2(elCheckbox, elInput, message = '') {
  elInput.value = '';
  status(Boolean(message), message, elCheckbox, elInput);
}

//Функція копіювання ключа доступу
function initCopyKey(container, wrapper) {
  if (!container.contains(wrapper)) return;
  container.addEventListener('click', async (event) => {

    if (notificationCheckbox?.checked) return;

    const copyDiv = event.target.closest('div.key');
    if (!copyDiv || !container.contains(copyDiv)) return;
    event.preventDefault();
    
    const copyText = copyDiv.querySelector('p');
    const key = copyText?.dataset.key;
    if (!key) return;
    
    await navigator.clipboard.writeText(key);
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    if (!isTouchDevice) status('', true, 'Скопійовано', '', '');
  });
}

//Функція для управління настройками групи
function initGroupSettings(container, wrapper) {
  if (!container.contains(wrapper)) return;

  container.addEventListener('click', async (event) => {
    const accessEl = event.target.closest('.setting-access');
    if (wrapper.contains(accessEl)) {
      event.preventDefault();
      
      if (notificationCheckbox?.checked) return;

      const groupId = accessEl.dataset.id;
      const currentAccess = accessEl.dataset.access;
      if (!groupId) return;

      const response = await sendApiRequest({
        action: 'accessGroup',
        groupId,
        access: currentAccess,
        signature: session.signature,
        time: session.time,
        token: session.token
      });

      if (!response) {
        status('', true, 'Помилка з’єднання з сервером', '', '');
        return;
      }

      if (response.sessionReset) {
        sessionStorage.clear();
        session = null;
        window.location.reload();
        return;
      }

      if (!response.success) {
        status('', true, response.message, '', '');
        return;
      }

      const settingRadio = document.getElementById(`on-setting-${groupId}`);
      if (settingRadio) settingRadio.checked = false;

      const textAccess = response.access === true ? 'Закрити' : 'Відкрити';
      setTimeout(() => {
        accessEl.dataset.access = response.access;
        accessEl.textContent = `${textAccess} доступ`;
      }, 1000);
      return;
    }

    const removeEl = event.target.closest('.setting-remove');
    if (removeEl && wrapper.contains(removeEl)) {
      event.preventDefault();
      if (notificationCheckbox?.checked) return;
    }
  });
}

function renderGroups(groupsData, wrapper) {
  if (!wrapper) return;

  const list = Array.isArray(groupsData) ? groupsData : groupsData ? [groupsData] : [];
  list.forEach((el) => {
    if (!el?.name) return;
    const textAccess = el.access === true ? 'Закрити' : 'Відкрити';

    wrapper.insertAdjacentHTML(
      'beforeend',
      `
        <input type="radio" name="frame" id="input-div-${el.id}" class="input">
        <label for="input-div-${el.id}" class="div-group">
          <div class="title-content-group">
            <p class="name-group">${el.name}</p>
            <div class="key">
              <p data-key="${el.key}">${el.key}</p>
              <div class="icons-copy">
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
          <input type="radio" name="on-off-setting-groups" id="on-setting-${el.id}" class="input">
          <label for="on-setting-${el.id}" class="input-setting">
            <span></span>
            <span></span>
            <span></span>
            <div class="setting-groups">
              <label for="off-setting-groups" class="label-off-setting"></label>
              <p class="setting-access" data-action="accessGroup" data-id="${el.id}" data-access="${el.access}">${textAccess} доступ</p>
              <p class="setting-remove" data-action="accessGroup" data-id="${el.id}" data-key="${el.key}">Видалити</p>
            </div>
          </label>
        </label>
      `
    );
  });
}

function adminAddMaterial(titleMaterial, frameContentMaterial) {
  titleMaterial.insertAdjacentHTML(
    'beforeend',
    `<label for="input-add-material" id="label-add-materials" class="label-add">
      <span></span>
      <span></span>
    </label>`
  );
}

function listenFormAddGroup(elForm, elInput, checkbox, onOffForm, frameContentGroups) {
  elForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const nameGroups = elInput.value.trim();
    if (!nameGroups) {
      status(false, true, 'Назву групи пуста. Введіть назву', checkbox, elInput);
      return;
    }

    status(true, false, '', checkbox, elInput);

    const newGroup = await sendApiRequest({
      action: 'addgroup',
      nameGroups,
      signature: session.signature,
      time: session.time,
      token: session.token
    });

    if (!newGroup) {
      console.log('Помилка з’єднання з сервером');
      resetInput_2(checkbox, elInput);
      return;
    }

    if (newGroup.success) {
      console.log(newGroup);
      resetInput_2(checkbox, elInput);
      if (onOffForm) onOffForm.checked = false;
      renderGroups(newGroup.groups, frameContentGroups);
      return;
    }

    if (newGroup.sessionReset) {
      sessionStorage.clear();
      session = null;
      window.location.reload();
      return;
    }

    console.log(newGroup.message || 'Не вдалося додати групу');
    status(false, true, newGroup.message, checkbox, elInput);
  });

  checkbox.addEventListener('change', () => {
    if (!checkbox.disabled) elForm.requestSubmit();
  });
}

function initWrapperActions(elInput, checkbox, wrapper, frameContentGroups) {
  console.log(0);
  if (!wrapper) return;
  console.log(1);

  wrapper.addEventListener('click', async (event) => {
    const target = event.target.closest('[data-action]');
    if (!target || !wrapper.contains(target)) return;
    if (notificationCheckbox?.checked) return;

    event.preventDefault();
    console.log(2);

    const { action, ...extraData } = target.dataset;
    const textInput =
      target.parentElement?.querySelector('input[type="text"]') ||
      wrapper.querySelector('#create-name-group');

    const payload = {
      action,
      ...(action === 'addgroup' ? { nameGroups: textInput?.value.trim() || '' } : {}),
      ...extraData,
      signature: session?.signature,
      time: session?.time,
      token: session?.token,
    };
    console.log(payload);

    const response = await sendApiRequest(payload);
    console.log(response);

    if (!response) {
      console.log('Помилка з’єднання з сервером');
      resetInput_2(checkbox, elInput, 'Помилка з’єднання з сервером');
      return;
    }

    if (response.success) {
      console.log(response);
      resetInput_2(checkbox, elInput, );
      return;
    }

    if (response.sessionReset) {
      sessionStorage.clear();
      session = null;
      window.location.reload();
      return;
    }

    if (!response.success) {
      status(true, response.message, checkbox, elInput);
      return;
    }

    console.log(response.message || 'Не вдалося додати групу');
    status(true, response.message, checkbox, elInput);
  });
}


function initApp (start, mapData) {
    const divMainContent = document.getElementById('contents');
    const divMaterial = document.getElementById('materials');
    const titleMaterial = document.querySelector('#materials .title');
    const frameContentMaterial = document.querySelector('#materials .frame-content');

    divMainContent.insertAdjacentHTML(
        'afterbegin',
        `<input type="radio" name="frame" id="input-group" class="input" checked>
        
        <input type="radio" name="on-off-setting-groups" id="off-setting-groups" class="input">`
    );

    divMaterial.insertAdjacentHTML(
        'beforebegin',
        `<div id="groups" class="content">
            <div class="title">
                <p>Групи:</p>
            </div>
            
            <div class="frame-content">
              <div class="frame-wrapper-content">
                <input type="radio" name="frame" id="on-create-group" class="input">
                <input type="radio" name="frame" id="off-create-group" class="input">
                <label for="on-create-group" class="wrapper-form-add-group">
                  <div id="text-button" class="content-button">
                    <p>Додати групу</p>
                    <div class="icon-copy">
                      <span></span>
                    </div>
                  </div>
                  <div id="add-groups-form" class="content-button">
                    <input type="text" id="create-name-group" placeholder="назва групи" autocomplete="off" autocorrect="off" spellcheck="false" autofocus>
                    <div id="label-add-name-group" data-action="addgroup">
                      <span></span>
                    </div>
                    <label for="off-create-group" id="off-create-from-group">
                      <span></span>
                    </label>
                  </div> 
                </label>
              </div>
            </div>
        </div>`
    );

    /*titleMaterial.insertAdjacentHTML(
      'beforeend',
      `<label for="input-group" id="label-off-material">
          <span></span>
          <span></span>
       </label>`
    );*/

    divMainContent.insertAdjacentHTML(
      'beforeend',
      `<input type="checkbox" id="on-off-notification" class="input">
       <div id="notification">
        <p id="text-notification"></p>
       </div>`
    );

    notificationCheckbox = divMainContent.querySelector('#on-off-notification');
    notificationText = divMainContent.querySelector('#text-notification');

    const frameContentGroups = document.querySelector('#groups .frame-content');
    const wrapper = frameContentGroups.querySelector('.frame-wrapper-content');

    initWrapperActions(document.getElementById('create-name-group'), document.getElementById('send-create-name-group'), wrapper, frameContentGroups);

    //initCopyKey(frameContentGroups, wrapper);
    //initGroupSettings(frameContentGroups, wrapper);

    /*listenFormAddGroup(
        document.getElementById('add-groups-form'),
        document.getElementById('create-name-group'),
        document.getElementById('send-create-name-group'),
        document.getElementById('on-create-group'),
        frameContentGroups
    );

    //візаєм один єдий слухаш на контейнер frame-wrapper-content, який дивиться якщо натиснутий інпут чи є в нього дата якщо так, то відправляємо запит який передає дату
    //тобто якщо це добавити групу в інпута є дата ми отримуєм значення і відправляєм у воркер
    if (Array.isArray(mapData) && mapData.length > 0) {
        adminAddMaterial(titleMaterial, frameContentMaterial);
        renderGroups(mapData, wrapper);
    }*/
    
};

