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
  divMaterial: document.getElementById('materials')
};

if(sessionStorage.length === 0) {
  if (valueEl.checkboxAccess.checked) {
    console.log('Сесія застаріла');
    window.location.reload();
  }
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted && sessionStorage.length > 0) {
    sessionStorage.clear();
    window.location.reload();
  }
});


//Рендер груп 
function renderGroups (start, map, divContent) {
  if (start) divContent.innerHTML = '';
  const list = Array.isArray(map) ? map : map ? [map] : [];

  list.forEach((el) => {
    if (!el || !el.name) return;
    divContent.insertAdjacentHTML(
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

//функції для адміністрування
function adminAddMaterial() {

};

function adminAddGroups(start, map) {
  valueEl.divMain.insertAdjacentHTML( 
    'afterbegin',
    `<input type="radio" name="menu" id="input-group" class="input" checked>
     <input type="radio" name="menu" id="input-material" class="input">
     
     <input type="checkbox" id="input-add-groups" class="input">
     <input type="checkbox" id="input-add-material" class="input">`
  );

  valueEl.divMaterial.insertAdjacentHTML(
    'beforeend',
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
  const divGroupsContent = document.querySelector('#groups .frame-content');

  const formElAddGroups = document.getElementById('add-groups-form');
  const inputElAddGroups = document.getElementById('create-name-group');
  const checkboxElAddGroups = document.getElementById('send-create-name-group');

  const checkboxOnOffFormAddGroups = document.getElementById('input-add-groups');


  listenFormAddGroup(formElAddGroups, inputElAddGroups, checkboxElAddGroups, checkboxOnOffFormAddGroups);

  if (Array.isArray(map) && map.length > 0) adminAddMaterial();
  renderGroups (start, map, divGroupsContent);
};

// Перевіряємо, чи символ є буквою (латиниця)
const isLetter = (char) => /^[a-zA-Z]$/.test(char);
let session = null;
let stanCheckbox = false;

const MIN_LOADING_MS = 3000; // мінімум тривалість


//зміна статуса
function statusEvent (value, text, textError, checkbox, input) {
  checkbox.checked = value;
  checkbox.disabled = value;
  input.readOnly = value;

  if (text) {
    valueEl.errorToggleEl.checked = true;
    valueEl.errorText.textContent = textError;
    setTimeout(() => {
      valueEl.errorToggleEl.checked = false;
      setTimeout(() => { valueEl.errorText.textContent = 'невірний код доступу'; }, 1000);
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
    statusEvent(false, true, 'невірний код доступу', valueEl.checkboxEl, valueEl.inputEl);
    return;
  }

  statusEvent(true, false, '', valueEl.checkboxEl, valueEl.inputEl);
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
    statusEvent(false, true, 'Помилка з’єднання з сервером', valueEl.checkboxEl, valueEl.inputEl);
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
      adminAddGroups(true, data.groups);
    } else {
      console.log('Вхід як звичайний користувач');
      session = true;
    }

    sessionStorage.setItem('session', JSON.stringify(session));

    recoveryInput(valueEl.inputEl);
    valueEl.checkboxAccess.checked = true;
    statusEvent(false, false, '', valueEl.checkboxEl, valueEl.inputEl);
  } else {
    console.log(data.message);
    recoveryInput(valueEl.inputEl);
    statusEvent(false, true, data.message, valueEl.checkboxEl, valueEl.inputEl);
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
      statusEvent(false, false, '', checkbox, elInput);
      return;
    }
    
    statusEvent(true, false, '', checkbox, elInput);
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
      statusEvent(false, false, '', checkbox, elInput);
      recoveryInput(elInput);
      return;
    }
    
    if (newgrop.success) {
      console.log(newgrop);
      statusEvent(false, false, '', checkbox, elInput);
      recoveryInput(elInput);
      onOffForm.checked = false;
      const divGroupsContent = document.querySelector('#groups .frame-content');
      renderGroups(false, newgrop.groups, divGroupsContent);
    } else {
      if (newgrop.sessionReset) {
        sessionStorage.clear();
        session = null;
        window.location.reload();
        return;
      }
      console.log(newgrop.message || 'Не вдалося додати групу');
      statusEvent(false, false, '', checkbox, elInput);
      recoveryInput(elInput);
    }
  });

  checkbox.addEventListener('change', () => {
    if (checkbox.disabled) return;
    elForm.requestSubmit();
  });
}

