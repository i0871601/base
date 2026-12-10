const WORKER_URL = 'https://base-sing-in.i087.workers.dev/';
const MIN_LOADING_MS = 3000;

const valueEl = {
  formEl: document.getElementById('auth-form'),
  inputEl: document.getElementById('access-code'),
  checkboxEl: document.getElementById('on-loading'),
  errorToggleEl: document.getElementById('error-toggle'),
  errorText: document.getElementById('error-msg'),
  checkboxAccess: document.getElementById('access-on-off'),
};

const isLetter = (char) => /^[a-zA-Z]$/.test(char);
let session = null;

if (sessionStorage.length === 0 && valueEl.checkboxAccess?.checked) {
  console.log('Сесія застаріла');
  window.location.reload();
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted && sessionStorage.length > 0) {
    sessionStorage.clear();
    window.location.reload();
  }
});


async function sendApiRequest(payload = {}) {
  try {
    const response = await fetch(WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await response.json();
  } catch (error) {
    console.log('Помилка запиту:', error);
    return null;
  }
}

function loadScript(src, onReady) {
  const script = document.createElement('script');
  script.src = src;
  script.onload = onReady;
  document.body.appendChild(script);
}


function statusEvent (value, error, message) {
  valueEl.checkboxEl.checked = value;
  valueEl.checkboxEl.disabled = value;
  valueEl.inputEl.readOnly = value;

  if (!error) return;

  valueEl.errorToggleEl.checked = true;
  valueEl.errorText.textContent = message;

  setTimeout(() => {
    valueEl.errorToggleEl.checked = false;
    setTimeout(() => {
      valueEl.errorText.textContent = 'невірний код доступу';
    }, 1000);
  }, 2000);
}

function resetInput(errorMsg = '') {
  valueEl.inputEl.value = '';
  valueEl.inputEl.type = 'text';
  statusEvent(false, Boolean(errorMsg), errorMsg);
}


/*function renderGroups(start, groupsData, container = valueEl.divGroupsContent) {
  if (!container) return;
  if (start) container.innerHTML = '';

  const list = Array.isArray(groupsData) ? groupsData : groupsData ? [groupsData] : [];
  list.forEach((el) => {
    if (!el?.name) return;
    container.insertAdjacentHTML(
      'beforeend',
      `
        <input type="radio" name="radio-groups" class="input">
        <div class="div-group">
          <p>${el.name}</p>
        </div>
      `
    );
  });
}

function adminAddMaterial() {}

function adminAddGroups(start, groups) {
  valueEl.divMain.insertAdjacentHTML(
    'afterbegin',
    `<input type="radio" name="menu" id="input-group" class="input" checked>
     <input type="radio" name="menu" id="input-material" class="input">
     
     <input type="checkbox" id="input-add-groups" class="input">
     <input type="checkbox" id="input-add-material" class="input">`
  );

  valueEl.divMaterial.insertAdjacentHTML(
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
          <label for="send-create-name-group">
            <span></span>
            <span></span>
          </label>
        </form>
      </div>
      <div class="frame-content">
        <p>Пусто</p>
      </div>
    </div>`
  );

  valueEl.divGroupsContent = document.querySelector('#groups .frame-content');

  listenFormAddGroup(
    document.getElementById('add-groups-form'),
    document.getElementById('create-name-group'),
    document.getElementById('send-create-name-group'),
    document.getElementById('input-add-groups')
  );

  if (Array.isArray(groups) && groups.length > 0) adminAddMaterial();
  renderGroups(start, groups);
}

function listenFormAddGroup(elForm, elInput, checkbox, onOffForm) {
  elForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const nameGroups = elInput.value.trim();
    if (!nameGroups) {
      statusEvent(false, false, '', checkbox, elInput);
      return;
    }

    statusEvent(true, false, '', checkbox, elInput);

    const newGroup = await sendApiRequest({
      action: 'addgroup',
      nameGroups,
      signature: session.signature,
      time: session.time,
      token: session.token
    });

    if (!newGroup) {
      console.log('Помилка з’єднання з сервером');
      resetInput(checkbox, elInput);
      return;
    }

    if (newGroup.success) {
      console.log(newGroup);
      resetInput(checkbox, elInput);
      if (onOffForm) onOffForm.checked = false;
      renderGroups(false, newGroup.groups);
      return;
    }

    if (newGroup.sessionReset) {
      sessionStorage.clear();
      session = null;
      window.location.reload();
      return;
    }

    console.log(newGroup.message || 'Не вдалося додати групу');
    statusEvent(false, false, '', checkbox, elInput);
  });

  checkbox.addEventListener('change', () => {
    if (!checkbox.disabled) elForm.requestSubmit();
  });
}*/

valueEl.inputEl.addEventListener('input', () => {
  if (valueEl.errorToggleEl.checked) valueEl.errorToggleEl.checked = false;
  const value = valueEl.inputEl.value;
  valueEl.inputEl.type = !value ? 'text' : isLetter(val[0]) ? 'text' : 'password';
});

valueEl.formEl.addEventListener('submit', async (event) => {
  event.preventDefault();

  const code = valueEl.inputEl.value.trim();
  if (!code) {
    statusEvent(false, true, 'введіть код доступу');
    return;
  }

  statusEvent(true, false, '');
  const startedAt = Date.now();

  const data = await sendApiRequest({ action: 'enter', code });

  const elapsed = Date.now() - startedAt;
  if (elapsed < MIN_LOADING_MS) {
    await new Promise((resolve) => setTimeout(resolve, MIN_LOADING_MS - elapsed));
  }

  if (!data) {
    console.log('Помилка з’єднання з сервером');
    resetInput('Помилка з’єднання з сервером');
    return;
  }

  if (!data.success) {
    console.log(data.message);
    resetInput(data.message);
    return;
  }

  console.log(data);

  if (data.token) {
    session = { signature: data.signature, time: data.time, token: data.token };
    sessionStorage.setItem('session', JSON.stringify(session));
    loadScript('./admin.js', () => {
      resetInput();
      valueEl.checkboxAccess.checked = true;
    });
    //adminAddGroups(true, data.groups);
  } else {
    console.log('Вхід як звичайний користувач');
    session = true;
    sessionStorage.setItem('session', JSON.stringify(session));
    loadScript('./user.js', () => {
      resetInput();
      valueEl.checkboxAccess.checked = true;
    });
  }
});

valueEl.checkboxEl.addEventListener('change', () => {
  if (!valueEl.checkboxEl.disabled) valueEl.formEl.requestSubmit();
});