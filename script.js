const WORKER_URL = 'https://base-sing-in.i087.workers.dev/';
const MIN_LOADING_MS = 2000;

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

valueEl.inputEl.addEventListener('input', () => {
  if (valueEl.errorToggleEl.checked) valueEl.errorToggleEl.checked = false;
  const key = valueEl.inputEl.value;
  valueEl.inputEl.type = !key ? 'text' : isLetter(key[0]) ? 'text' : 'password';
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
      window.initApp?.(true, data.groups)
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