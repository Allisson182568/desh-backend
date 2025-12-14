require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { tuyaRequest } = require('./tuya');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (_, res) => {
  res.send('Desh Backend OK 🚀');
});

// =======================
// TUYA OAUTH - LOGIN USER
// =======================

// 1) iniciar login
app.get('/auth/tuya/login', (req, res) => {
  const redirectUri =
    'https://inspiredly-agglutinable-jaxon.ngrok-free.dev/auth/tuya/callback';

  const url =
    'https://app-h5.tuyaus.com/d/login' +
    `?client_id=${process.env.TUYA_ACCESS_ID}` +
    `&response_type=code` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}`;

  res.redirect(url);
});

// 2) callback da Tuya
app.get('/auth/tuya/callback', (req, res) => {
  const { code } = req.query;

  if (!code) {
    return res.status(400).send('❌ Code não recebido');
  }

  res.send(`
    <h1>LOGIN TUYA OK 🚀</h1>
    <p>Authorization Code:</p>
    <pre>${code}</pre>
    <p>Agora chame: <code>/auth/tuya/token?code=${code}</code></p>
  `);
});

// 3) trocar code por access_token
app.get('/auth/tuya/token', async (req, res) => {
  const { code } = req.query;
  if (!code) return res.status(400).json({ error: 'code obrigatório' });

  try {
    const response = await axios.post(
      'https://openapi.tuyaus.com/v1.0/oauth/token',
      {
        grant_type: 'authorization_code',
        code,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          client_id: process.env.TUYA_ACCESS_ID,
          client_secret: process.env.TUYA_ACCESS_SECRET,
        },
      }
    );

    res.json(response.data);
  } catch (err) {
    res.status(500).json({
      error: 'Erro ao trocar code por token',
      details: err.response?.data || err.message,
    });
  }
});

const PORT = 3000;
app.listen(PORT, () =>
  console.log(`🚀 Backend rodando em http://localhost:${PORT}`)
);