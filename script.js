const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const dashboard = document.getElementById('dashboard');
const userInfo = document.getElementById('userInfo');
const loginMsg = document.getElementById('loginMsg');
const registerMsg = document.getElementById('registerMsg');

function showTab(tab) {
  loginForm.classList.toggle('hidden', tab !== 'login');
  registerForm.classList.toggle('hidden', tab !== 'register');
  tabLogin.classList.toggle('active', tab === 'login');
  tabRegister.classList.toggle('active', tab === 'register');
}

tabLogin.addEventListener('click', () => showTab('login'));
tabRegister.addEventListener('click', () => showTab('register'));

// Ao carregar a página, verifica se já existe uma sessão válida (cookie)
async function checkSession() {
  const res = await fetch('/api/me');
  if (res.ok) {
    const data = await res.json();
    showDashboard(data.user);
  }
}

function showDashboard(user) {
  loginForm.classList.add('hidden');
  registerForm.classList.add('hidden');
  dashboard.classList.remove('hidden');
  userInfo.textContent = `Logado como ${user.name || user.email}`;
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginMsg.textContent = '';

  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      loginMsg.textContent = data.error;
      return;
    }

    showDashboard(data.user);
  } catch (err) {
    loginMsg.textContent = 'Erro de conexão com o servidor.';
  }
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  registerMsg.textContent = '';

  const name = document.getElementById('registerName').value;
  const email = document.getElementById('registerEmail').value;
  const password = document.getElementById('registerPassword').value;

  try {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      registerMsg.textContent = data.error;
      return;
    }

    registerMsg.textContent = 'Conta criada! Redirecionando para o login...';
    setTimeout(() => showTab('login'), 1200);
  } catch (err) {
    registerMsg.textContent = 'Erro de conexão com o servidor.';
  }
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  location.reload();
});

checkSession();
