const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function fixDeviceStatus() {
  // 找到所有有活跃工单的设备
  const activeTickets = await prisma.ticket.findMany({
    where: { status: { in: ["PENDING", "ASSIGNED", "IN_PROGRESS", "PENDING_REVIEW", "REOPENED"] } },
    select: { deviceId: true },
    distinct: ["deviceId"],
  });
  const activeDeviceIds = new Set(activeTickets.map(t => t.deviceId).filter(Boolean));
  console.log("活跃工单涉及设备数:", activeDeviceIds.size);

  // 找到所有 MAINTENANCE 或 FAULT 状态但没有活跃工单的设备
  const stuckDevices = await prisma.device.findMany({
    where: {
      status: { in: ["MAINTENANCE", "FAULT"] },
      id: { notIn: [...activeDeviceIds] },
    },
    select: { id: true, code: true, name: true, status: true },
  });
  console.log("需要恢复在线的设备数:", stuckDevices.length);
  for (const d of stuckDevices) {
    console.log("修复:", d.code, d.name, d.status, "-> ONLINE");
    await prisma.device.update({ where: { id: d.id }, data: { status: "ONLINE" } });
  }
  console.log("完成");
  await prisma.$disconnect();
}
fixDeviceStatus().catch(e => { console.error(e); process.exit(1); });
