"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 初始化数据...');
    const adminPw = await bcrypt.hash('admin123', 10);
    const admin = await prisma.user.upsert({
        where: { username: 'admin' }, update: {},
        create: { username: 'admin', password: adminPw, realName: '系统管理员', role: 'ADMIN', phone: '13800000000', department: '信息中心' },
    });
    const managerPw = await bcrypt.hash('manager123', 10);
    await prisma.user.upsert({
        where: { username: 'manager' }, update: {},
        create: { username: 'manager', password: managerPw, realName: '运维主管', role: 'MANAGER', phone: '13800000001', department: '运维部' },
    });
    const techPw = await bcrypt.hash('tech123', 10);
    await prisma.user.upsert({
        where: { username: 'tech01' }, update: {},
        create: { username: 'tech01', password: techPw, realName: '张三', role: 'TECHNICIAN', phone: '13800000002', department: '运维部' },
    });
    const east = await prisma.deviceCategory.upsert({
        where: { id: 'cat-east' }, update: {},
        create: { id: 'cat-east', name: '东区', code: 'EAST', level: 1, sort: 1 },
    });
    const west = await prisma.deviceCategory.upsert({
        where: { id: 'cat-west' }, update: {},
        create: { id: 'cat-west', name: '西区', code: 'WEST', level: 1, sort: 2 },
    });
    const north = await prisma.deviceCategory.upsert({
        where: { id: 'cat-north' }, update: {},
        create: { id: 'cat-north', name: '北区', code: 'NORTH', level: 1, sort: 3 },
    });
    await prisma.deviceCategory.upsert({
        where: { id: 'cat-east-gate' }, update: {},
        create: { id: 'cat-east-gate', name: '东门监控', code: 'EAST-GATE', parentId: east.id, level: 2, sort: 1 },
    });
    await prisma.deviceCategory.upsert({
        where: { id: 'cat-east-park' }, update: {},
        create: { id: 'cat-east-park', name: '东区停车场', code: 'EAST-PARK', parentId: east.id, level: 2, sort: 2 },
    });
    await prisma.deviceCategory.upsert({
        where: { id: 'cat-west-square' }, update: {},
        create: { id: 'cat-west-square', name: '西区广场', code: 'WEST-SQR', parentId: west.id, level: 2, sort: 1 },
    });
    await prisma.deviceCategory.upsert({
        where: { id: 'cat-north-road' }, update: {},
        create: { id: 'cat-north-road', name: '北门主路', code: 'NORTH-ROAD', parentId: north.id, level: 2, sort: 1 },
    });
    const devices = [
        { code: 'CAM-001', name: '东门入口摄像头', type: '枪机', location: '东门岗亭', status: 'ONLINE', longitude: 116.397, latitude: 39.908, categoryId: 'cat-east-gate' },
        { code: 'CAM-002', name: '西门球机', type: '球机', location: '西门停车场', status: 'ONLINE', longitude: 116.382, latitude: 39.915, categoryId: 'cat-west-square' },
        { code: 'CAM-003', name: '中心广场热成像', type: '热成像', location: '中心广场', status: 'FAULT', longitude: 116.390, latitude: 39.912, categoryId: 'cat-west-square' },
        { code: 'CAM-004', name: '北门全景', type: '全景', location: '北门主路', status: 'OFFLINE', longitude: 116.395, latitude: 39.920, categoryId: 'cat-north-road' },
        { code: 'CAM-005', name: '南门监控点', type: '枪机', location: '南门入口', status: 'ONLINE', longitude: 116.388, latitude: 39.905, categoryId: 'cat-east-gate' },
    ];
    for (const d of devices) {
        await prisma.device.upsert({ where: { code: d.code }, update: {}, create: d });
    }
    const device = await prisma.device.findFirst({ where: { code: 'CAM-003' } });
    if (device) {
        await prisma.ticket.create({
            data: {
                ticketNo: 'TW20260417001', title: '中心广场热成像摄像头故障',
                description: '摄像头画面黑屏，疑似供电模块损坏，需要现场排查。',
                type: 'FAULT_REPAIR', priority: 'HIGH', status: 'PENDING',
                deviceId: device.id, creatorId: admin.id,
            },
        });
    }
    console.log('✅ 初始化完成！');
    console.log('   admin/admin123 | manager/manager123 | tech01/tech123');
}
main().catch(console.error).finally(() => prisma.$disconnect());
//# sourceMappingURL=seed.js.map