require('dotenv').config();
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;
const SALT_ROUNDS = 12;

if (!JWT_SECRET) {
  console.error('ERRO: defina JWT_SECRET no arquivo .env');
  process.exit(1);
}

// Middlewares de segurança e utilitários
app.use(helmet());
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// "Banco de dados" em memória - troque por PostgreSQL/MySQL/MongoDB em produção
const users = new Map(); // email -> { email, passwordHash, name }

// Limita tentativas de login para dificultar ataques de força bruta
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5,
  message: { error: 'Muitas tentativas de login. Tente novamente em 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Validação de e-mail e de força da senha
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function validateCredentials(email, password) {
  if (!email || !EMAIL_REGEX.test(email)) {
    return 'E-mail inválido.';
  }
  if (!password || !PASSWORD_REGEX.test(password)) {
    return 'A senha deve ter no mínimo 8 caracteres, incluindo maiúscula, minúscula e número.';
  }
  return null;
}

// Cadastro de usuário
app.post('/api/register', async (req, res) => {
  const { email, password, name } = req.body;

  const erro = validateCredentials(email, password);
  if (erro) return res.status(400).json({ error: erro });

  if (users.has(email)) {
    return res.status(409).json({ error: 'Este e-mail já está cadastrado.' });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  users.set(email, { email, passwordHash, name: name || '' });

  return res.status(201).json({ message: 'Usuário criado com sucesso.' });
});

// Login
app.post('/api/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body;

  // Mensagem genérica: não revela se o problema foi o e-mail ou a senha
  const erroGenerico = { error: 'E-mail ou senha inválidos.' };

  if (!email || !password) return res.status(400).json(erroGenerico);

  const user = users.get(email);
  if (!user) return res.status(401).json(erroGenerico);

  const senhaCorreta = await bcrypt.compare(password, user.passwordHash);
  if (!senhaCorreta) return res.status(401).json(erroGenerico);

  const token = jwt.sign(
    { email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  res.cookie('token', token, {
    httpOnly: true, // JS do navegador não consegue ler o cookie (protege contra XSS)
    secure: process.env.NODE_ENV === 'production', // exige HTTPS em produção
    sameSite: 'strict', // ajuda a proteger contra CSRF
    maxAge: 60 * 60 * 1000, // 1 hora
  });

  return res.json({
    message: 'Login realizado com sucesso.',
    user: { email: user.email, name: user.name },
  });
});

// Logout
app.post('/api/logout', (req, res) => {
  res.clearCookie('token');
  return res.json({ message: 'Logout realizado com sucesso.' });
});

// Middleware que protege rotas privadas
function authenticateToken(req, res, next) {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Não autenticado.' });

  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) return res.status(403).json({ error: 'Token inválido ou expirado.' });
    req.user = payload;
    next();
  });
}

// Rota protegida de exemplo
app.get('/api/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
