// refresh-qr.js — 生成体验版小程序码（永不过期）
// 通过 getwxacodeunlimit API + env_version=trial 生成
// 每次刷新编译最新代码，但二维码图片固定不变

const https = require('https');
const fs = require('fs');
const path = require('path');

const APPID = 'wx7dfb1f347ecbb518';
const SECRET = '32a3c032d72841eacac363794383349c';
const OUTPUT = '/opt/tianwang-ticket/server/uploads/mini-app-experience.png';

function postJSON(urlStr, data) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const body = JSON.stringify(data);
    const opts = {
      hostname: url.hostname,
      path: url.pathname + url.search,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    };
    const req = https.request(opts, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        const ct = res.headers['content-type'] || '';
        if (ct.includes('image')) resolve({ image: buf });
        else resolve({ text: buf.toString() });
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function main() {
  // 1. Get access token
  const tResp = await postJSON(
    'https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=' + APPID + '&secret=' + SECRET,
    {}
  );
  const tData = JSON.parse(tResp.text);
  if (!tData.access_token) {
    console.error('Failed to get token:', tResp.text);
    process.exit(1);
  }
  const token = tData.access_token;

  // 2. Generate trial version QR code (never expires)
  const qr = await postJSON(
    'https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=' + token,
    {
      scene: 'from=qrcode',
      env_version: 'trial',
      check_path: false,
      width: 430
    }
  );

  if (qr.image) {
    fs.writeFileSync(OUTPUT, qr.image);
    console.log(new Date().toISOString() + ': Trial QR refreshed (' + qr.image.length + ' bytes)');
  } else {
    console.error('QR generation failed:', qr.text);
    process.exit(1);
  }
}

main().catch(e => { console.error(e); process.exit(1); });
