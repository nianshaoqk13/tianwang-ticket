const ci = require('/usr/local/lib/node_modules/miniprogram-ci');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

const APPID = 'wx7dfb1f347ecbb518';
const PROJECT_PATH = '/opt/tianwang-ticket/mini-app';
const PRIVATE_KEY = '/opt/tianwang-ticket/certs/private.wx7dfb1f347ecbb518.key';
const OUTPUT_DIR = '/opt/tianwang-ticket/server/uploads';

async function main() {
    const version = process.argv[2] || (() => {
        const d = new Date();
        return (d.getMonth()+1) + String(d.getDate()).padStart(2,'0') + '.' + String(d.getHours()).padStart(2,'0') + String(d.getMinutes()).padStart(2,'0');
    })();
    const desc = process.argv[3] || '自动发布体验版';

    console.log('\n============================================');
    console.log('🚀 天网工单小程序 - 体验版发布');
    console.log('============================================');
    console.log('  版本:  v' + version);
    console.log('  描述:  ' + desc);
    console.log('============================================\n');

    const project = new ci.Project({
        appid: APPID,
        type: 'miniProgram',
        projectPath: PROJECT_PATH,
        privateKeyPath: PRIVATE_KEY,
        ignores: ['node_modules/**/*'],
    });

    const qrcodeFile = path.join(OUTPUT_DIR, 'mini-app-trial-' + version + '.png');

    console.log('📤 正式上传代码版本...');

    await ci.upload({
        project,
        version,
        desc,
        setting: {
            es6: true,
            minify: true,
            autoPrefixWXSS: true,
        },
        robot: 1,
    });

    console.log('✅ 代码上传成功，正在生成体验版二维码...');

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
    });

    // tar.gz package
    const tarFile = 'mini-app-' + new Date().toISOString().replace(/[-:T]/g,'').slice(0,13) + '.tar.gz';
    execSync('cd /opt/tianwang-ticket && tar czf server/uploads/' + tarFile + ' mini-app/');

    // Update "latest" symlink
    const latestLink = path.join(OUTPUT_DIR, 'mini-app-trial-latest.png');
    try { fs.unlinkSync(latestLink); } catch(e) {}
    fs.symlinkSync(path.basename(qrcodeFile), latestLink);
    console.log('✅ 已更新 latest 二维码链接');

    console.log('\n============================================');
    console.log('✅ 体验版发布成功！');
    console.log('============================================');
    console.log('  版本:  v' + version);
    console.log('  二维码: http://yxtx.setbug.cn/uploads/mini-app-trial-' + version + '.png');
    console.log('  下载包: http://yxtx.setbug.cn/uploads/' + tarFile);
    console.log('');
    console.log('  扫码即可体验，无需打开微信开发者工具');
    console.log('============================================');
}

main().catch(e => {
    console.error('❌ 发布失败:', e.message || e);
    process.exit(1);
});
