let notificationCheckbox = null;
let notificationText = null;

function status (value, error, message, elCheckbox, elInput) {
  if (value !== '' && elCheckbox && elInput) {
    elCheckbox.checked = value;
    elCheckbox.disabled = value;
    elInput.readOnly = value;
  }

  if (!error) return;

  notificationCheckbox.checked = true;
  notificationText.textContent = message;

  setTimeout(() => {
    notificationCheckbox.checked = false;
    setTimeout(() => {
      notificationText.textContent = '';
    }, 1000);
  }, 2000);
}

function resetInput_2(elCheckbox, elInput, message = '') {
  elInput.value = '';
  elInput.type = 'text';
  status(false, Boolean(message), message, elCheckbox, elInput);
}


/*function initCopyKey(container, wrapper) {
  if (!container.contains(wrapper)) return;

  container.addEventListener('click', async (event) => {
    const copyDiv = event.target.closest('div.key');
    if (!copyDiv || !container.contains(copyDiv)) return;
    event.preventDefault();

    const copyBtn = event.target.closest('.icons-copy');
    if (!copyBtn || !copyDiv.contains(copyBtn)) return;

    const key = copyBtn.dataset.key;
    if (!key) return;

    await navigator.clipboard.writeText(key);

    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    if (!isTouchDevice) status('', true, 'Скопійовано', '', '');
  });
}*/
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

function initGroupSettings(container, wrapper) {
  if (!container.contains(wrapper)) return;

  container.addEventListener('click', async (event) => {
    const accessEl = event.target.closest('.setting-access');
    if (wrapper.contains(accessEl)) {
      event.preventDefault();
      console.log('1');
      
      if (notificationCheckbox?.checked) return;

      const groupId = accessEl.dataset.id;
      const currentAccess = Number(accessEl.dataset.access);
      if (!groupId || (currentAccess !== 0 && currentAccess !== 1)) {
        console.log('2');
        return;
      }
      const response = await sendApiRequest({
        action: 'accessGroup',
        groupId,
        access: currentAccess,
        signature: session.signature,
        time: session.time,
        token: session.token
      });
      console.log(response);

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

      const nextAccess = Number(response.access);
      accessEl.dataset.access = String(nextAccess);
      accessEl.textContent = `${nextAccess === 1 ? 'Закрити' : 'Відкрити'} доступ`;
      return;
    }

    const removeEl = event.target.closest('.setting-remove');
    if (removeEl && wrapper.contains(removeEl)) {
      event.preventDefault();
      if (notificationCheckbox?.checked) return;
    }
  });
}

function renderGroups(start, groupsData, container) {
  if (!container) return;
  if (start) {
    container.innerHTML = '';
  }
  if (getComputedStyle(container).justifyContent !== 'flex-start') container.style.justifyContent = 'flex-start';
  let wrapper = container.querySelector('div.frame-wrapper-content');
  if (!wrapper) {
    container.insertAdjacentHTML(
      'beforeend',
      '<div class="frame-wrapper-content"></div>'
    );
    wrapper = container.querySelector('div.frame-wrapper-content');
    initCopyKey(container, wrapper);
    initGroupSettings(container, wrapper);
  }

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
              <p class="setting-access" data-id="${el.id}" data-access="${el.access}">${textAccess} доступ</p>
              <p class="setting-remove" data-id="${el.id}" data-key="${el.key}">Видалити</p>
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
      renderGroups(false, newGroup.groups, frameContentGroups);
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

function initApp (start, mapData) {
    const divMainContent = document.getElementById('contents');
    const divMaterial = document.getElementById('materials');
    const titleMaterial = document.querySelector('#materials .title');
    const frameContentMaterial = document.querySelector('#materials .frame-content');

    divMainContent.insertAdjacentHTML(
        'afterbegin',
        `<input type="radio" name="frame" id="input-group" class="input" checked>
        
        <input type="checkbox" id="input-add-groups" class="input">
        <input type="checkbox" id="input-add-material" class="input">
        
        <input type="radio" name="on-off-setting-groups" id="off-setting-groups" class="input">`
    );

    divMaterial.insertAdjacentHTML(
        'beforebegin',
        `<div id="groups" class="content">
            <div class="title">
                <p>Групи:</p>
                <label for="input-add-groups" id="label-add-group" class="label-add">
                    <span></span>
                    <span></span>
                </label>
                <form id="add-groups-form">
                    <input type="checkbox" id="send-create-name-group" class="input">
                    <input type="text" id="create-name-group" placeholder="назва групи" autocomplete="off" autocorrect="off" spellcheck="false" autofocus>
                    
                    <label for="send-create-name-group" class="label-add-name-group">
                        <span></span>
                        <span></span>
                    </label>
                </form>
            </div>
            
            <div class="frame-content"></div>
        </div>`
    );

    titleMaterial.insertAdjacentHTML(
      'beforeend',
      `<label for="input-group" id="label-off-material">
          <span></span>
          <span></span>
       </label>`
    );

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

    listenFormAddGroup(
        document.getElementById('add-groups-form'),
        document.getElementById('create-name-group'),
        document.getElementById('send-create-name-group'),
        document.getElementById('input-add-groups'),
        frameContentGroups
    );

    if (Array.isArray(mapData) && mapData.length > 0) {
        adminAddMaterial(titleMaterial, frameContentMaterial);
        renderGroups(start, mapData, frameContentGroups);
    } else {
        frameContentMaterial.insertAdjacentHTML (
            'afterbegin',
            `<p>Немає груп</p>`
        );
    }
};