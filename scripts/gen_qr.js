const ci = require('/usr/local/lib/node_modules/miniprogram-ci');

const project = new ci.Project({
    appid: 'wx7dfb1f347ecbb518',
    type: 'miniProgram',
    projectPath: '/opt/tianwang-ticket/mini-app',
    privateKeyPath: '/opt/tianwang-ticket/certs/private.wx7dfb1f347ecbb518.key',
    ignores: ['node_modules/**/*'],
});

async function main() {
    await ci.preview({
        project,
        version: '1.5.0',
        desc: '体验版',
        setting: { es6: true, minify: true, autoPrefixWXSS: true },
        robot: 1,
        qrcodeFormat: 'image',
        qrcodeOutputDest: '/opt/tianwang-ticket/server/uploads/wechat-qr.png',
    });
    console.log('QR_OK');
}
main().catch(e => { console.error('ERR:', e.message); process.exit(1); });
