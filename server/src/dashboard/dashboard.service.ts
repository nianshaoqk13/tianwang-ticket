import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import * as dayjs from 'dayjs';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async stats() {
    const today = dayjs().startOf('day').toDate();
    const thisMonth = dayjs().startOf('month').toDate();

    const [
      totalTickets, pendingTickets, assignedTickets, inProgressTickets,
      completedTickets, closedTickets, todayTickets, monthTickets,
      urgentTickets, pendingReviewTickets, reopenedTickets,
      deviceStats, avgCloseTime,
      priorityStats, typeStats,
    ] = await Promise.all([
      this.prisma.ticket.count(),
      this.prisma.ticket.count({ where: { status: 'PENDING' } }),
      this.prisma.ticket.count({ where: { status: 'ASSIGNED' } }),
      this.prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
      this.prisma.ticket.count({ where: { status: 'COMPLETED' } }),
      this.prisma.ticket.count({ where: { status: 'CLOSED' } }),
      this.prisma.ticket.count({ where: { createdAt: { gte: today } } }),
      this.prisma.ticket.count({ where: { createdAt: { gte: thisMonth } } }),
      this.prisma.ticket.count({ where: { priority: 'URGENT', status: { notIn: ['COMPLETED', 'CLOSED'] }, type: { not: 'NEW_BUILD' } } }),
      this.prisma.ticket.count({ where: { status: 'PENDING_REVIEW' } }),
      this.prisma.ticket.count({ where: { status: 'REOPENED', type: { not: 'NEW_BUILD' } } }),
      this.prisma.device.findMany({ select: { status: true, categoryId: true, category: { select: { name: true, level: true, parent: { select: { name: true } } } } } }),
      this.prisma.ticket.findMany({
        where: { status: 'CLOSED', updatedAt: { gte: thisMonth } },
        select: { createdAt: true, updatedAt: true },
        take: 100,
      }),
      this.prisma.ticket.groupBy({ by: ['priority'], _count: true, where: { status: { notIn: ['CLOSED'] } } }),
      this.prisma.ticket.groupBy({ by: ['type'], _count: true, where: { status: { notIn: ['CLOSED'] } } }),
    ]);

    const devices: any = { total: 0, online: 0, offline: 0, fault: 0, maintenance: 0 };
    // 排除建设类设备（新建项目的设备不计入在线率）
    const buildCatNames = ['2025天网新建', '天网新建2026', '天网新建'];
    const effectiveDevices = deviceStats.filter((d: any) => {
      const catName = d.category?.name || '';
      return !buildCatNames.some(bn => catName.includes(bn));
    });
    effectiveDevices.forEach((d: any) => {
      devices.total++;
      if (d.status === 'ONLINE') devices.online++;
      else if (d.status === 'OFFLINE') devices.offline++;
      else if (d.status === 'FAULT') devices.fault++;
      else if (d.status === 'MAINTENANCE') devices.maintenance++;
    });
    devices.onlineRate = devices.total > 0 ? parseFloat((devices.online / devices.total * 100).toFixed(2)) : 0;

    // 按区域+项目分组在线率
    const projectMap: Record<string, { total: number; online: number; fault: number; offline: number }> = {};
    effectiveDevices.forEach((d: any) => {
      const region = d.category?.parent?.name || '';
      const project = d.category?.name || '未分类';
      const key = region ? region + '-' + project : project;
      if (!projectMap[key]) projectMap[key] = { total: 0, online: 0, fault: 0, offline: 0 };
      projectMap[key].total++;
      if (d.status === 'ONLINE') projectMap[key].online++;
      else if (d.status === 'FAULT') projectMap[key].fault++;
      else if (d.status === 'OFFLINE') projectMap[key].offline++;
    });
    const projectRates = Object.entries(projectMap).map(([name, s]) => ({
      name, total: s.total, online: s.online, fault: s.fault, offline: s.offline,
      onlineRate: s.total > 0 ? parseFloat((s.online / s.total * 100).toFixed(2)) : 0,
    })).sort((a, b) => b.total - a.total);

    let avgResolveHours = 0;
    if (avgCloseTime.length > 0) {
      const totalMs = avgCloseTime.reduce((sum, t) => sum + (t.updatedAt.getTime() - t.createdAt.getTime()), 0);
      avgResolveHours = Math.round(totalMs / avgCloseTime.length / 3600000 * 10) / 10;
    }

    const activeTickets = pendingTickets + assignedTickets + inProgressTickets + pendingReviewTickets + reopenedTickets;
    const completionRate = totalTickets > 0 ? Math.round((closedTickets + completedTickets) / totalTickets * 100) : 0;

    // Priority distribution
    const priorityLabels: Record<string, string> = { LOW: '低', NORMAL: '普通', HIGH: '高', URGENT: '紧急' };
    const priorityDist = priorityStats.map(p => ({ name: priorityLabels[p.priority] || p.priority, value: p._count }));

    // Type distribution
    const typeLabels: Record<string, string> = {
      FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
      INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他',
    };
    const typeDist = typeStats.map(t => ({ name: typeLabels[t.type] || t.type, value: t._count }));

    return {
      tickets: {
        total: totalTickets,
        pending: pendingTickets,
        assigned: assignedTickets,
        inProgress: inProgressTickets,
        pendingReview: pendingReviewTickets,
        completed: completedTickets,
        closed: closedTickets,
        reopened: reopenedTickets,
        today: todayTickets,
        month: monthTickets,
        urgent: urgentTickets,
        active: activeTickets,
        completionRate,
      },
      devices,
      performance: {
        avgResolveHours,
        completionRate,
      },
      priorityDistribution: priorityDist,
      typeDistribution: typeDist,
    };
  }

  async recentTickets(limit = 10) {
    return this.prisma.ticket.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, ticketNo: true, title: true, type: true, priority: true,
        status: true, assigneeId: true, createdAt: true, updatedAt: true,
        creator: { select: { realName: true } },
        assignee: { select: { realName: true } },
        device: { select: { code: true, name: true, location: true } },
      },
    });
  }

  async trend(days: number = 7) {
    const now = dayjs();
    const start = now.subtract(days - 1, 'day').startOf('day').toDate();

    const tickets = await this.prisma.ticket.findMany({
      where: { createdAt: { gte: start } },
      select: { createdAt: true, status: true, type: true },
    });

    const closedTickets = await this.prisma.ticket.findMany({
      where: { status: 'CLOSED', updatedAt: { gte: start } },
      select: { updatedAt: true },
    });

    const trendMap: Record<string, { date: string; total: number; completed: number; created: number }> = {};
    for (let i = 0; i < days; i++) {
      const d = now.subtract(days - 1 - i, 'day');
      const key = d.format('YYYY-MM-DD');
      trendMap[key] = { date: key, total: 0, completed: 0, created: 0 };
    }

    tickets.forEach(t => {
      const key = dayjs(t.createdAt).format('YYYY-MM-DD');
      if (trendMap[key]) {
        trendMap[key].total++;
        trendMap[key].created++;
      }
    });

    closedTickets.forEach(t => {
      const key = dayjs(t.updatedAt).format('YYYY-MM-DD');
      if (trendMap[key]) trendMap[key].completed++;
    });

    return Object.values(trendMap);
  }

  async typeDistribution() {
    const types = await this.prisma.ticket.groupBy({
      by: ['type'],
      _count: true,
      where: { status: { notIn: ['CLOSED'] } },
    });

    const typeLabels: Record<string, string> = {
      FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
      INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他',
    };

    return types.map(t => ({
      name: typeLabels[t.type] || t.type,
      value: t._count,
    }));
  }

  async technicianStats() {
    const technicians = await this.prisma.user.findMany({
      where: { role: 'TECHNICIAN', isActive: true },
      select: {
        id: true, realName: true,
        _count: {
          select: {
            assignedTickets: { where: { status: { in: ['IN_PROGRESS', 'ASSIGNED'] } } },
          },
        },
      },
    });

    const closedCounts = await Promise.all(
      technicians.map(t =>
        this.prisma.ticket.count({
          where: { assigneeId: t.id, status: 'CLOSED' },
        }),
      ),
    );

    const completedCounts = await Promise.all(
      technicians.map(t =>
        this.prisma.ticket.count({
          where: { assigneeId: t.id, status: 'IN_PROGRESS' },
        }),
      ),
    );

    // 协助工单统计
    const ticketsWithHelpers = await this.prisma.ticket.findMany({
      where: { helperIds: { not: null }, status: { in: ['IN_PROGRESS', 'ASSIGNED'] } },
      select: { helperIds: true },
    });

    return technicians.map((t, i) => ({
      id: t.id,
      realName: t.realName,
      activeTickets: t._count.assignedTickets,
      closedTickets: closedCounts[i],
      inProgressTickets: completedCounts[i],
      helpedTickets: ticketsWithHelpers.filter(tk => (tk.helperIds || '').split(',').includes(t.id)).length,
    }));
  }

  // ========== 新增：区域设备分布 ==========
  async regionDistribution() {
    const buildCatNames = ['2025天网新建', '天网新建2026', '天网新建'];
    const buildCats = await this.prisma.deviceCategory.findMany({
      where: { name: { in: buildCatNames } },
      select: { id: true },
    });
    const buildCatIds = buildCats.map(c => c.id);
    const devices = await this.prisma.device.groupBy({
      by: ['location'],
      _count: true,
      _avg: { longitude: true, latitude: true },
      where: { categoryId: { notIn: buildCatIds } },
    });

    const regionLabels: Record<string, string> = {
      '经开区': '经开区', '岳池县': '岳池县', '广安区': '广安区',
    };

    return devices.map(d => ({
      name: regionLabels[d.location] || d.location || '未分配',
      value: d._count,
    }));
  }

  // ========== 新增：工单优先级分布 ==========
  async priorityDistribution() {
    const priorities = await this.prisma.ticket.groupBy({
      by: ['priority'],
      _count: true,
      where: { status: { notIn: ['CLOSED'] } },
    });

    const labels: Record<string, string> = { LOW: '低', NORMAL: '普通', HIGH: '高', URGENT: '紧急' };
    const colors: Record<string, string> = { LOW: '#8c8c8c', NORMAL: '#1890ff', HIGH: '#faad14', URGENT: '#f5222d' };

    return priorities.map(p => ({
      name: labels[p.priority] || p.priority,
      value: p._count,
      color: colors[p.priority] || '#1890ff',
    }));
  }

  // ========== 新增：工单时效分析 ==========
  async ticketAging() {
    const now = dayjs();
    const activeTickets = await this.prisma.ticket.findMany({
      where: { status: { notIn: ['CLOSED', 'COMPLETED'] }, type: { not: 'NEW_BUILD' } },
      select: { createdAt: true, priority: true, status: true, type: true, assignee: { select: { realName: true } } },
    });

    // Aging buckets: <1h, 1-4h, 4-8h, 8-24h, 1-3d, >3d
    const buckets = [
      { label: '<1小时', min: 0, max: 1, count: 0 },
      { label: '1-4小时', min: 1, max: 4, count: 0 },
      { label: '4-8小时', min: 4, max: 8, count: 0 },
      { label: '8-24小时', min: 8, max: 24, count: 0 },
      { label: '1-3天', min: 24, max: 72, count: 0 },
      { label: '>3天', min: 72, max: Infinity, count: 0 },
    ];

    let totalHours = 0;
    let overdueCount = 0; // >24h

    activeTickets.forEach(t => {
      const hours = now.diff(dayjs(t.createdAt), 'hour', true);
      totalHours += hours;
      if (hours > 24) overdueCount++;
      for (const b of buckets) {
        if (hours >= b.min && hours < b.max) { b.count++; break; }
      }
    });

    const avgHours = activeTickets.length > 0 ? Math.round(totalHours / activeTickets.length * 10) / 10 : 0;

    return {
      buckets: buckets.map(b => ({ label: b.label, value: b.count })),
      avgHours,
      overdueCount,
      totalActive: activeTickets.length,
    };
  }

  // ========== 新增：技术员完成率排行 ==========
  async technicianRanking() {
    const technicians = await this.prisma.user.findMany({
      where: { role: 'TECHNICIAN', isActive: true },
      select: { id: true, realName: true },
    });

    const results = await Promise.all(technicians.map(async (t) => {
      const [total, closed, inProgress, assigned] = await Promise.all([
        this.prisma.ticket.count({ where: { assigneeId: t.id } }),
        this.prisma.ticket.count({ where: { assigneeId: t.id, status: 'CLOSED' } }),
        this.prisma.ticket.count({ where: { assigneeId: t.id, status: 'IN_PROGRESS' } }),
        this.prisma.ticket.count({ where: { assigneeId: t.id, status: 'ASSIGNED' } }),
      ]);
      return {
        id: t.id,
        realName: t.realName,
        total,
        closed,
        inProgress,
        assigned,
        completionRate: total > 0 ? Math.round(closed / total * 100) : 0,
      };
    }));

    return results.sort((a, b) => b.closed - a.closed);
  }

  // ========== 新增：今日实时统计 ==========
  async todaySummary() {
    const today = dayjs().startOf('day').toDate();
    const [created, closed, inProgress] = await Promise.all([
      this.prisma.ticket.count({ where: { createdAt: { gte: today } } }),
      this.prisma.ticket.count({ where: { status: 'CLOSED', updatedAt: { gte: today } } }),
      this.prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
    ]);
    return { created, closed, inProgress, net: created - closed };
  }

  // ========== 新增：按项目（设备分类）统计在线率 ==========
  async projectStats() {
    const categories = await this.prisma.deviceCategory.findMany({
      where: { level: 2, isActive: true },
      include: {
        devices: {
          select: { status: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return categories.map(cat => {
      const total = cat.devices.length;
      const online = cat.devices.filter(d => d.status === 'ONLINE').length;
      const fault = cat.devices.filter(d => d.status === 'FAULT').length;
      const offline = cat.devices.filter(d => d.status === 'OFFLINE').length;
      const maintenance = cat.devices.filter(d => d.status === 'MAINTENANCE').length;
      return {
        name: cat.name,
        total,
        online,
        fault,
        offline,
        maintenance,
        onlineRate: total > 0 ? parseFloat((online / total * 100).toFixed(2)) : 0,
      };
    }).filter(p => p.total > 0);
  }


  // ========== 今日各步骤完成统计 ==========
  async todayStepStats(permissionGroup?: string) {
    const today = dayjs().startOf('day').toDate();

    // 查找今日完成各步骤的建设工单
    const whereBase: any = {
      type: 'NEW_BUILD',
      OR: [
        { step1At: { gte: today } },
        { step2At: { gte: today } },
        { step3At: { gte: today } },
        { step4At: { gte: today } },
      ],
    };

    // 如果指定 permissionGroup，只统计同组用户的工单
    if (permissionGroup) {
      const groupUsers = await this.prisma.user.findMany({
        where: { permissionGroup, isActive: true },
        select: { id: true },
      });
      const userIds = groupUsers.map(u => u.id);
      whereBase.creatorId = { in: userIds };
    }

    const tickets = await this.prisma.ticket.findMany({
      where: whereBase,
      select: {
        step1At: true, step2At: true, step3At: true, step4At: true,
        currentStep: true, status: true,
      },
    });

    let step1 = 0, step2 = 0, step3 = 0, step4 = 0;
    tickets.forEach(t => {
      if (t.step1At && dayjs(t.step1At).isAfter(today)) step1++;
      if (t.step2At && dayjs(t.step2At).isAfter(today)) step2++;
      if (t.step3At && dayjs(t.step3At).isAfter(today)) step3++;
      if (t.step4At && dayjs(t.step4At).isAfter(today)) step4++;
    });

    return { step1, step2, step3, step4, total: step1 + step2 + step3 + step4 };
  }

}
