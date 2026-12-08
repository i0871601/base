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
  divMaterial: document.getElementById('materials'),

  formElAddGroups: document.getElementById('add-groups-form'),
  inputElAddGroups: document.getElementById('create-name-group')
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

// Перевіряємо, чи символ є буквою (латиниця)
const isLetter = (char) => /^[a-zA-Z]$/.test(char);
let session = null;
let stanCheckbox = false;
let textError = "";

const MIN_LOADING_MS = 3000; // мінімум тривалість

function adminAdd() {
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
};


//зміна статуса
function statusEvent (value, text) {
  stanCheckbox = value;
  valueEl.checkboxEl.checked = value;
  valueEl.checkboxEl.disabled = value;
  valueEl.inputEl.readOnly = value;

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
    statusEvent(false, true);
    return;
  }

  statusEvent(true, false);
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

    recoveryInput();
    statusEvent(false, true);
    return;
  }

  if (data.success) {
    console.log(data);

    if (data.token) {
      session = {
        token: data.token,
        expiresAt: data.expiresAt
      };
      sessionStorage.setItem('session', JSON.stringify(session));
      adminAdd();
    } else {
      console.log('Вхід як звичайний користувач');
      // рендер користувача
    }

    recoveryInput();
    valueEl.checkboxAccess.checked = true;
    statusEvent(false, false);
  } else {
    console.log(data.message || 'Невірний код доступу');
    recoveryInput(valueEl.inputEl);
    statusEvent(false, true);
  }
});

valueEl.checkboxEl.addEventListener('change', () => {
  if (stanCheckbox) return;
  valueEl.formEl.requestSubmit();
});


valueEl.formElAddGroups.addEventListener('submit', async (event) => {
  event.preventDefault();

  const nameGroups = valueEl.inputElAddGroups.value.trim();
  if (!nameGroups) return;

  const startedAt = Date.now();

  const payload = {
    action: 'addgroup',
    nameGroups
  }

  const data = await sendApiRequest(WORKER_URL, payload);

  if (!data) {
    console.log('Помилка з’єднання з сервером');
    recoveryInput(valueEl.inputElAddGroups);
    return;
  }

  if (data.success) {
    console.log(data);
    recoveryInput(valueEl.inputElAddGroups);
  }
});
