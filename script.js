const WORKER_URL = 'https://base-sing-in.i087.workers.dev/';

const valueEl = {
  formEl: document.getElementById('auth-form'),
  inputEl: document.getElementById('access-code'),
  
  checkboxEl: document.getElementById('on-loading'),
  buttonEl: document.getElementById('button'),
  stanButtonOn: document.getElementById('on'),
  stanButtonLoading: document.getElementById('loading'),
  
  errorToggleEl: document.getElementById('error-toggle'),
  errorText: document.getElementById('error-msg'),
  
  checkboxAccess: document.getElementById('access-on-off'),
  
  divMain: document.getElementById('contents'),
  divGroups: document.getElementById('groups'),
  divGroupsTitle: document.querySelector('#groups .title'),
  divGroupsContent: document.querySelector('#groups .frame-content'),
  divMaterial: document.getElementById('materials')
};

if(sessionStorage.length === 0) {
  if (valueEl.checkboxAccess.checked) {
    console.log('Сесія астаріла');
    window.location.reload();
  }
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted && sessionStorage.length > 0) {
    sessionStorage.clear();
    window.location.reload();
  }
});

//функції для адміністрування
function adminAddMaterial() {

};

function adminAddGroups(map) {
  valueEl.divMain.insertAdjacentHTML( 
    'afterbegin',
    `<input type="checkbox" id="input-add-groups" class="input">
     <input type="checkbox" id="input-add-material" class="input">`
  );

  valueEl.divGroupsTitle.insertAdjacentHTML(
    'beforeend',
    `<label for="input-add-groups" id="label-add-group" class="label-add">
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
      </form>`
  );
  const formElAddGroups = document.getElementById('add-groups-form');
  const inputElAddGroups = document.getElementById('create-name-group');
  const checkboxElAddGroups = document.getElementById('send-create-name-group');

  const checkboxOnOffFormAddGroups = document.getElementById('input-add-groups');

  listenFormAddGroup(formElAddGroups, inputElAddGroups, checkboxElAddGroups, checkboxOnOffFormAddGroups);

  if (Array.isArray(map) && map.length > 0) adminAddMaterial();
};

//Рендер груп 
function renderGroups (start, map) {
  if (start) valueEl.divGroupsContent.innerHTML = '';
  const list = Array.isArray(map) ? map : map ? [map] : [];

  list.forEach((el) => {
    if (!el || !el.name) return;
    valueEl.divGroupsContent.insertAdjacentHTML(
      'beforeend',
      `
        <input type="radio" name="radio-groups" class="input">
        <div class="div-group">
          <p>${el.name}</p>
        </div>
      `
    );
  });
};
// Перевіряємо, чи символ є буквою (латиниця)
const isLetter = (char) => /^[a-zA-Z]$/.test(char);
let session = null;
let stanCheckbox = false;
let textError = "";

const MIN_LOADING_MS = 3000; // мінімум тривалість


//зміна статуса
function statusEvent (value, text, checkbox, input) {
  checkbox.checked = value;
  checkbox.disabled = value;
  input.readOnly = value;

  if (text) {
    valueEl.errorToggleEl.checked = true;
    setTimeout(() => {
      valueEl.errorToggleEl.checked = false;
    }, 1000);
  }
}
//Відновлення інпуту
function recoveryInput (element) {
  element.value = '';
  element.type = 'text';
}

//універсальний відправник
async function sendApiRequest(url, payload = {}) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    try {
      return await response.json();
    } catch {
      return null;
    }
  } catch (error) {
    console.log('Помилка запиту:', error);
    return null;
  }
}


//Перевірка ведення
valueEl.inputEl.addEventListener('input', () => {
  if (valueEl.errorToggleEl.checked) valueEl.errorToggleEl.checked = false;

  const value = valueEl.inputEl.value;

  if (!value) {
    valueEl.inputEl.type = "text";
    return;
  }

  const firstChar = value[0];
  valueEl.inputEl.type = isLetter(firstChar) ? 'text' : 'password';
});


//відправка і отримання доступу
valueEl.formEl.addEventListener('submit', async (event) => {
  event.preventDefault();

  const code = valueEl.inputEl.value.trim();
  if (!code) {
    statusEvent(false, true, valueEl.checkboxEl, valueEl.inputEl);
    return;
  }

  statusEvent(true, false, valueEl.checkboxEl, valueEl.inputEl);
  const startedAt = Date.now();

  const payload = {
    action: 'login',
    code
  };

  const data = await sendApiRequest(WORKER_URL, payload);

  const elapsed = Date.now() - startedAt;
  if (elapsed < MIN_LOADING_MS) {
    await new Promise((resolve) => setTimeout(resolve, MIN_LOADING_MS - elapsed));
  }

  if (!data) {
    console.log('Помилка з’єднання з сервером');

    recoveryInput(valueEl.inputEl);
    statusEvent(false, true, valueEl.checkboxEl, valueEl.inputEl);
    return;
  }

  if (data.success) {
    console.log(data);

    if (data.token) {
      session = {
        signature: data.signature,
        time: data.time,
        token: data.token
      };
      adminAddGroups(data.groups);
    } else {
      console.log('Вхід як звичайний користувач');
      session = true;
    }

    if (data.groups) renderGroups(true, data.groups);

    sessionStorage.setItem('session', JSON.stringify(session));

    recoveryInput(valueEl.inputEl);
    valueEl.checkboxAccess.checked = true;
    statusEvent(false, false, valueEl.checkboxEl, valueEl.inputEl);
  } else {
    console.log(data.message || 'Невірний код доступу');
    recoveryInput(valueEl.inputEl);
    statusEvent(false, true, valueEl.checkboxEl, valueEl.inputEl);
  }
});

valueEl.checkboxEl.addEventListener('change', () => {
  if (valueEl.checkboxEl.disabled) return;
  valueEl.formEl.requestSubmit();
});

//Функції слухачі
function listenFormAddGroup (elForm, elInput, checkbox, onOffForm) {

  elForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    
    const nameGroups = elInput.value.trim();
    if (!nameGroups) {
      statusEvent(false, false, checkbox, elInput);
      return;
    }
    
    statusEvent(true, false, checkbox, elInput);
    const startedAt = Date.now();
    
    const payload = {
      action: 'addgroup',
      nameGroups,
      signature: session.signature,
      time: session.time,
      token: session.token
    }
    
    const newgrop = await sendApiRequest(WORKER_URL, payload);
    
    if (!newgrop) {
      console.log('Помилка з’єднання з сервером');
      statusEvent(false, false, checkbox, elInput);
      recoveryInput(elInput);
      return;
    }
    
    if (newgrop.success) {
      console.log(newgrop);
      statusEvent(false, false, checkbox, elInput);
      recoveryInput(elInput);
      onOffForm.checked = false;
      renderGroups(false, newgrop.groups);
    } else {
      if (newgrop.sessionReset) {
        sessionStorage.clear();
        session = null;
        window.location.reload();
        return;
      }
      console.log(newgrop.message || 'Не вдалося додати групу');
      statusEvent(false, false, checkbox, elInput);
    }
  });

  checkbox.addEventListener('change', () => {
    if (checkbox.disabled) return;
    elForm.requestSubmit();
  });
}

