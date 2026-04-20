const ci = require('/usr/local/lib/node_modules/miniprogram-ci');
const path = require('path');

const APPID = 'wx7dfb1f347ecbb518';
const PROJECT_PATH = '/opt/tianwang-ticket/mini-app';
const PRIVATE_KEY = '/opt/tianwang-ticket/certs/private.wx7dfb1f347ecbb518.key';
const OUTPUT_DIR = '/opt/tianwang-ticket/server/uploads';

async function main() {
    const version = process.argv[2] || '1.5.0';
    const desc = process.argv[3] || '正式版本提交审核';

    const project = new ci.Project({
        appid: APPID,
        type: 'miniProgram',
        projectPath: PROJECT_PATH,
        privateKeyPath: PRIVATE_KEY,
        ignores: ['node_modules/**/*'],
    });

    // 1. Upload code
    console.log('📤 上传代码...');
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
    console.log('✅ 代码上传成功');

    // 2. Submit for review
    console.log('📋 提交审核...');
    try {
        const result = await ci.submit({
            project,
            version,
            desc,
            robot: 1,
        });
        console.log('✅ 提交审核成功!');
        console.log('审核提交详情:', JSON.stringify(result, null, 2));
    } catch (e) {
        console.error('⚠️ 提交审核失败:', e.message || e);
        console.log('');
        console.log('可能原因:');
        console.log('1. 代码中仍有未解决的问题');
        console.log('2. 小程序尚未完成类目设置');
        console.log('3. 需要先在微信后台完成其他配置');
        console.log('');
        console.log('代码已上传成功，可手动在微信后台提交审核');
    }
}

main().catch(e => {
    console.error('❌ 失败:', e.message || e);
    process.exit(1);
});
