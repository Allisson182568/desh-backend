const axios = require('axios');
const crypto = require('crypto');

const ACCESS_ID = process.env.TUYA_ACCESS_ID;
const ACCESS_SECRET = process.env.TUYA_ACCESS_SECRET;
const BASE_URL = process.env.TUYA_BASE_URL;

let cachedToken = null;
let tokenExpire = 0;

function sign({ method, path, body = '', timestamp, accessToken = '' }) {
  const contentHash = crypto
    .createHash('sha256')
    .update(body)
    .digest('hex');

  const stringToSign = [
    method.toUpperCase(),
    contentHash,
    '',
    path,
  ].join('\n');

  const signStr = ACCESS_ID + accessToken + timestamp + stringToSign;

  return crypto
    .createHmac('sha256', ACCESS_SECRET)
    .update(signStr)
    .digest('hex')
    .toUpperCase();
}

async function getAccessToken() {
  const now = Date.now();
  if (cachedToken && now < tokenExpire) return cachedToken;

  const path = '/v1.0/token?grant_type=1';
  const timestamp = `${Date.now()}`;

  const signature = sign({
    method: 'GET',
    path,
    timestamp,
  });

  const res = await axios.get(BASE_URL + path, {
    headers: {
      'client_id': ACCESS_ID,
      'sign': signature,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
    },
  });

  if (!res.data.success) {
    throw new Error('Erro ao obter token Tuya');
  }

  cachedToken = res.data.result.access_token;
  tokenExpire = now + res.data.result.expire_time * 1000 - 60000;

  return cachedToken;
}

async function tuyaRequest(method, path, body = {}) {
  const accessToken = await getAccessToken();
  const timestamp = `${Date.now()}`;
  const bodyStr = method === 'GET' ? '' : JSON.stringify(body);

  const signature = sign({
    method,
    path,
    body: bodyStr,
    timestamp,
    accessToken,
  });

  const res = await axios({
    method,
    url: BASE_URL + path,
    data: bodyStr || undefined,
    headers: {
      'client_id': ACCESS_ID,
      'access_token': accessToken,
      'sign': signature,
      't': timestamp,
      'sign_method': 'HMAC-SHA256',
      'Content-Type': 'application/json',
    },
  });

  if (!res.data.success) {
    throw new Error(res.data.msg || 'Erro Tuya');
  }

  return res.data.result;
}

module.exports = { tuyaRequest };