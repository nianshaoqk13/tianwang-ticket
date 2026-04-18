// /opt/tianwang-ticket/scripts/preview-trial.js
// 自动生成体验版 + 二维码
const ci = require('miniprogram-ci');
const path = require('path');
const fs = require('fs');

const APPID = 'wx7dfb1f347ecbb518';
const PROJECT_PATH = path.resolve(__dirname, '..');
const PRIVATE_KEY = path.resolve(__dirname, '..', 'certs', 'private.wx7dfb1f347ecbb518.key');
const OUTPUT_DIR = path.resolve(__dirname, '..', 'server', 'uploads');

async function main() {
    const version = process.argv[2] || (() => {
        const d = new Date();
        return `${d.getMonth()+1}${String(d.getDate()).padStart(2,'0')}.${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`;
    })();
    const desc = process.argv[3] || '自动发布体验版';

    console.log(`\n============================================`);
    console.log(`🚀 天网工单小程序 - 体验版发布`);
    console.log(`============================================`);
    console.log(`  版本:  v${version}`);
    console.log(`  描述:  ${desc}`);
    console.log(`============================================\n`);

    const project = new ci.Project({
        appid: APPID,
        type: 'miniProgram',
        projectPath: PROJECT_PATH,
        privateKeyPath: PRIVATE_KEY,
        ignores: ['node_modules/**/*'],
    });

    // 生成体验版二维码
    console.log('📤 上传并生成体验版二维码...');
    const qrcodeFile = path.join(OUTPUT_DIR, `mini-app-trial-${version}.png`);

    await ci.preview({
        project,
        version,
        desc,
        setting: {
            es6: true,
            minify: true,
            autoPrefixWXSS: true,
        },
        robot: 1,
        qrcodeFormat: 'image',
        qrcodeOutputDest: qrcodeFile,
        onProgressUpdate: (info) => {
            if (info.id && info.message) {
                const status = info.status === 'done' ? '✅' : info.status === 'doing' ? '⏳' : '•';
                if (info.id === '50000003' || info.message.includes('Seal') || info.message.includes('upload') || info.message.includes('Pack')) {
                    console.log(`  ${status} ${info.message}`);
                }
            }
        },
    });

    console.log(`\n============================================`);
    console.log(`✅ 体验版发布成功！`);
    console.log(`============================================`);
    console.log(`  版本:  v${version}`);
    console.log(`  二维码: ${qrcodeFile}`);
    console.log(`  下载:  http://yxtx.setbug.cn/uploads/mini-app-trial-${version}.png`);
    console.log(``);
    console.log(`  扫码即可体验，无需打开微信开发者工具`);
    console.log(`============================================`);

    // 也生成一个 tar.gz 包
    const { execSync } = require('child_process');
    const tarFile = `mini-app-${new Date().toISOString().replace(/[-:T]/g,'').slice(0,13)}.tar.gz`;
    execSync(`cd ${PROJECT_PATH}/.. && tar czf server/uploads/${tarFile} mini-app/`);
    console.log(`  下载包: http://yxtx.setbug.cn/uploads/${tarFile}`);
}

main().catch(e => {
    console.error('❌ 发布失败:', e.message || e);
    process.exit(1);
});
