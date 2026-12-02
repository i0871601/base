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

// Перевіряємо, чи символ є буквою (латиниця)
const isLetter = (char) => /^[a-zA-Z]$/.test(char);
let session = null;
let stanCheckbox = false;

const MIN_LOADING_MS = 3000; // мінімум тривалість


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


//Перевірка ведення
valueEl.inputEl.addEventListener('input', () => {
  if (valueEl.errorToggleEl.checked) valueEl.errorToggleEl.checked = false;

  const value = valueEl.inputEl.value;

  if (!value) {
    valueEl.inputEl.type = "text";
    return
  }

  const firstChar = value[0];
  valueEl.inputEl.type = isLetter(firstChar) ? 'text' : 'password';
});

function adminAdd() {
  valueEl.divMain.insertAdjacentHTML( 
    'afterbegin',
    `<input type="radio" name="menu" id="input-group" class="input" checked>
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
  
  //const titleEl = valueEl.divMaterial.querySelector('.title');
  /*titleEl.insertAdjacentHTML(
    'beforeend',
    `<label for="input-add-material">
        <span></span>
    </label>`
  );*/
};

//зміна статуса
function statusEvent (value) {
  stanCheckbox = value;
  valueEl.checkboxEl.checked = value;
  valueEl.checkboxEl.disabled = value;
  valueEl.inputEl.readOnly = value;
}

//відправка і отримання доступу
valueEl.formEl.addEventListener('submit', async (event) => {
  event.preventDefault();


  const code = valueEl.inputEl.value.trim();
  if (!code) {
    statusEvent(false);
    valueEl.errorToggleEl.checked = true;
    setTimeout(() => {
      valueEl.errorToggleEl.checked = false;
    }, 1000);
    return;
  }

  statusEvent(true);
  const startedAt = Date.now();


  try {
    //а далі треба сказати якщо що виключим стан та чекбокс фолс чере 2 секунди(думаю хватить на максимум чи краще 3?), мінімум через 1,5 секунду, якщо відповідь прийде раніше тоді берем мінімум, 
    const response = await fetch(WORKER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ code })
    });

    const data = await response.json();

    const elapsed = Date.now() - startedAt;
    if (elapsed < MIN_LOADING_MS) {
      await new Promise((resolve) => setTimeout(resolve, MIN_LOADING_MS - elapsed));
    }

    if (response.ok && data.success) {
      if (data.token) {
        session = {
          token: data.token,
          expiresAt: data.expiresAt
        };
        sessionStorage.setItem('session', JSON.stringify(session));
        adminAdd();
      }
      else {
        session = null;
        console.log('Вхід як звичайний користувач');
      }

      valueEl.inputEl.value = '';
      valueEl.inputEl.type = 'text';
      valueEl.checkboxAccess.checked = true;
    } else {
      console.log(data.message || 'Невірний код доступу');
      valueEl.inputEl.value = '';
      valueEl.inputEl.type = 'text';
      statusEvent(false);
    }
  } catch (error) {
    const elapsed = Date.now() - startedAt;
    if (elapsed < MIN_LOADING_MS) {
      await new Promise((resolve) => setTimeout(resolve, MIN_LOADING_MS - elapsed));
    }
    console.log('Помилка запиту:', error);
    console.log('Помилка з’єднання з сервером');
  } finally {
    statusEvent(false);
  }
});

valueEl.checkboxEl.addEventListener('change', () => {
  if (stanCheckbox) return;
  valueEl.formEl.requestSubmit();
});
