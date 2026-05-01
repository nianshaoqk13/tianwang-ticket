import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import * as dayjs from 'dayjs';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  private getDateRange(range: string, startDate?: string, endDate?: string) {
    const now = dayjs();
    let start: dayjs.Dayjs, end: dayjs.Dayjs;
    switch (range) {
      case 'today': start = now.startOf('day'); end = now.endOf('day'); break;
      case 'yesterday': start = now.subtract(1, 'day').startOf('day'); end = now.subtract(1, 'day').endOf('day'); break;
      case '7days': start = now.subtract(6, 'day').startOf('day'); end = now.endOf('day'); break;
      case '30days': start = now.subtract(29, 'day').startOf('day'); end = now.endOf('day'); break;
      case 'thisMonth': start = now.startOf('month'); end = now.endOf('month'); break;
      case 'lastMonth': start = now.subtract(1, 'month').startOf('month'); end = now.subtract(1, 'month').endOf('month'); break;
      case 'custom': start = startDate ? dayjs(startDate).startOf('day') : now.subtract(30, 'day').startOf('day'); end = endDate ? dayjs(endDate).endOf('day') : now.endOf('day'); break;
      default: start = now.subtract(6, 'day').startOf('day'); end = now.endOf('day');
    }
    return { start: start.toDate(), end: end.toDate() };
  }

  /** Get solution names by category for filtering */
  private async getSolutionNamesByCategory(category?: string): Promise<string[] | null> {
    if (!category || category === 'all') return null;
    const templates = await this.prisma.solutionTemplate.findMany({
      where: { category, isActive: true },
      select: { name: true },
    });
    return templates.map(t => t.name);
  }

  private readonly statusMap: Record<string, string> = {
    PENDING: '待处理', ASSIGNED: '已指派', IN_PROGRESS: '处理中',
    PENDING_REVIEW: '待审核', COMPLETED: '已完成', CLOSED: '已关闭', REOPENED: '已重开',
  };
  private readonly priorityMap: Record<string, string> = { LOW: '低', NORMAL: '普通', HIGH: '高', URGENT: '紧急' };
  private readonly typeMap: Record<string, string> = {
    FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
    INSPECTION: '巡检', UPGRADE: '升级改造', OTHER: '其他', NEW_BUILD: '新建建设',
  };
  private readonly roleMap: Record<string, string> = { ADMIN: '管理员', MANAGER: '主管', TECHNICIAN: '技术员', VIEWER: '查看者' };

  private readonly categoryMap: Record<string, string> = {
    link: '链路问题', power: '无电问题', device: '设备故障', other: '其他原因',
  };

  async ticketReport(range: string, startDate?: string, endDate?: string, solutionCategory?: string) {
    const { start, end } = this.getDateRange(range, startDate, endDate);
    const where: any = { createdAt: { gte: start, lte: end } };

    // Solution category filter
    const solutionNames = await this.getSolutionNamesByCategory(solutionCategory);
    if (solutionNames) {
      where.solution = { in: solutionNames };
    }

    const [total, byStatus, byPriority, byType, completedTickets, dailyTrend] = await Promise.all([
      this.prisma.ticket.count({ where }),
      this.prisma.ticket.groupBy({ by: ['status'], where, _count: true }),
      this.prisma.ticket.groupBy({ by: ['priority'], where, _count: true }),
      this.prisma.ticket.groupBy({ by: ['type'], where, _count: true }),
      this.prisma.ticket.findMany({ where: { ...where, completedAt: { not: null }, startedAt: { not: null } }, select: { startedAt: true, completedAt: true } }),
      this.getDailyTrend(start, end, solutionNames),
    ]);

    let avgProcessHours = 0;
    if (completedTickets.length > 0) {
      const totalHours = completedTickets.reduce((sum, t) => sum + (t.completedAt.getTime() - t.startedAt.getTime()) / 3600000, 0);
      avgProcessHours = Math.round((totalHours / completedTickets.length) * 10) / 10;
    }

    const closedCount = byStatus.find((s) => ['COMPLETED', 'CLOSED'].includes(s.status))?._count || 0;
    const completionRate = total > 0 ? Math.round((closedCount / total) * 100) : 0;

    // Solution distribution (when filtering by category, show individual solutions)
    let bySolution: { label: string; value: number }[] = [];
    if (solutionCategory && solutionCategory !== 'all') {
      const solutionFilter = solutionNames
        ? { in: solutionNames }
        : { not: null };
      const grouped = await this.prisma.ticket.groupBy({
        by: ['solution'],
        where: { ...where, solution: solutionFilter },
        _count: true,
      });
      bySolution = grouped
        .map(g => ({ label: g.solution || '未填写', value: g._count }))
        .sort((a, b) => b.value - a.value);
    }

    return {
      total, completionRate, avgProcessHours,
      byStatus: byStatus.map((s) => ({ label: this.statusMap[s.status] || s.status, value: s._count, key: s.status })),
      byPriority: byPriority.map((p) => ({ label: this.priorityMap[p.priority] || p.priority, value: p._count, key: p.priority })),
      byType: byType.map((t) => ({ label: this.typeMap[t.type] || t.type, value: t._count, key: t.type })),
      bySolution,
      dailyTrend,
      projectOnlineRates: await this.getProjectOnlineRates(),
      dateRange: { start, end },
    };
  }

  async getProjectOnlineRates() {
    const buildCatNames = ['2025天网新建', '天网新建2026', '天网新建'];
    const devices = await this.prisma.device.findMany({
      select: { status: true, category: { select: { name: true, level: true, parent: { select: { name: true } } } } },
    });
    const effective = devices.filter((d: any) => {
      const catName = d.category?.name || '';
      return !buildCatNames.some(bn => catName.includes(bn));
    });
    const projectMap: Record<string, { total: number; online: number; fault: number }> = {};
    effective.forEach((d: any) => {
      const region = d.category?.parent?.name || '';
      const project = d.category?.name || '未分类';
      const key = region ? region + '-' + project : project;
      if (!projectMap[key]) projectMap[key] = { total: 0, online: 0, fault: 0 };
      projectMap[key].total++;
      if (d.status === 'ONLINE') projectMap[key].online++;
      else if (d.status === 'FAULT') projectMap[key].fault++;
    });
    return Object.entries(projectMap).map(([name, s]) => ({
      name, total: s.total, online: s.online, fault: s.fault,
      onlineRate: s.total > 0 ? Math.round(s.online / s.total * 100) : 0,
    })).sort((a, b) => b.total - a.total);
  }

  private async getDailyTrend(start: Date, end: Date, solutionNames?: string[] | null) {
    const where: any = { createdAt: { gte: start, lte: end } };
    if (solutionNames) {
      where.solution = { in: solutionNames };
    }
    const tickets = await this.prisma.ticket.findMany({
      where,
      select: { createdAt: true, status: true },
    });
    const trendMap: Record<string, { date: string; total: number; completed: number }> = {};
    let current = dayjs(start);
    const endD = dayjs(end);
    while (current.isBefore(endD) || current.isSame(endD, 'day')) {
      const key = current.format('YYYY-MM-DD');
      trendMap[key] = { date: key, total: 0, completed: 0 };
      current = current.add(1, 'day');
    }
    tickets.forEach((t) => {
      const key = dayjs(t.createdAt).format('YYYY-MM-DD');
      if (trendMap[key]) {
        trendMap[key].total++;
        if (['COMPLETED', 'CLOSED'].includes(t.status)) trendMap[key].completed++;
      }
    });
    return Object.values(trendMap).sort((a, b) => a.date.localeCompare(b.date));
  }

  async employeeReport(range: string, startDate?: string, endDate?: string) {
    const { start, end } = this.getDateRange(range, startDate, endDate);
    const dateFilter = { createdAt: { gte: start, lte: end } };

    const technicians = await this.prisma.user.findMany({
      where: { role: { in: ['TECHNICIAN', 'MANAGER'] }, isActive: true },
      select: {
        id: true, realName: true, role: true, department: true, phone: true,
        assignedTickets: { where: dateFilter, select: { id: true, status: true, priority: true, startedAt: true, completedAt: true, createdAt: true } },
        createdTickets: { where: dateFilter, select: { id: true, status: true } },
      },
    });

    const allTicketsWithHelpers = await this.prisma.ticket.findMany({
      where: { ...dateFilter, helperIds: { not: null } },
      select: { id: true, helperIds: true, status: true },
    });

    const employeeStats = technicians.map((emp) => {
      const assigned = emp.assignedTickets;
      const created = emp.createdTickets;
      const helpedTickets = allTicketsWithHelpers.filter(t => (t.helperIds || '').split(',').filter(Boolean).includes(emp.id));
      const completed = assigned.filter((t) => ['COMPLETED', 'CLOSED'].includes(t.status));
      const inProgress = assigned.filter((t) => t.status === 'IN_PROGRESS');
      const pending = assigned.filter((t) => ['PENDING', 'ASSIGNED'].includes(t.status));
      const urgent = assigned.filter((t) => t.priority === 'URGENT');

      let avgHours = 0;
      const completedWithTime = completed.filter((t) => t.startedAt && t.completedAt);
      if (completedWithTime.length > 0) {
        const totalH = completedWithTime.reduce((s, t) => s + (t.completedAt.getTime() - t.startedAt.getTime()) / 3600000, 0);
        avgHours = Math.round((totalH / completedWithTime.length) * 10) / 10;
      }
      const rate = assigned.length > 0 ? Math.round((completed.length / assigned.length) * 100) : 0;

      return {
        id: emp.id, realName: emp.realName, role: emp.role, department: emp.department, phone: emp.phone,
        totalAssigned: assigned.length, totalCreated: created.length, helpedCount: helpedTickets.length,
        completed: completed.length, inProgress: inProgress.length, pending: pending.length,
        urgent: urgent.length, completionRate: rate, avgProcessHours: avgHours,
      };
    });

    employeeStats.sort((a, b) => b.totalAssigned - a.totalAssigned);
    return { employees: employeeStats, dateRange: { start, end } };
  }

  async exportTicketsCsv(range: string, startDate?: string, endDate?: string, solutionCategory?: string, filters?: { status?: string; type?: string; priority?: string; keyword?: string; categoryId?: string; assigneeId?: string }) {
    const { start, end } = this.getDateRange(range, startDate, endDate);
    const where: any = { createdAt: { gte: start, lte: end } };

    // Solution category filter
    const solutionNames = await this.getSolutionNamesByCategory(solutionCategory);
    if (solutionNames) {
      where.solution = { in: solutionNames };
    }

    // Additional filters
    if (filters?.status) where.status = filters.status;
    if (filters?.type) where.type = filters.type;
    if (filters?.priority) where.priority = filters.priority;
    if (filters?.assigneeId) where.assigneeId = filters.assigneeId;
    if (filters?.keyword) {
      where.OR = [
        { ticketNo: { contains: filters.keyword } },
        { title: { contains: filters.keyword } },
      ];
    }
    if (filters?.categoryId) {
      const childCats = await this.prisma.deviceCategory.findMany({ where: { parentId: filters.categoryId }, select: { id: true } });
      const catIds = [filters.categoryId, ...childCats.map(c => c.id)];
      where.device = { categoryId: { in: catIds } };
    }

    const tickets = await this.prisma.ticket.findMany({
      where,
      include: {
        creator: { select: { realName: true } },
        assignee: { select: { realName: true } },
        device: { select: { code: true, name: true, location: true, category: { select: { name: true, parent: { select: { name: true } } } } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Get helper names
    const allHIds = new Set<string>();
    tickets.forEach(t => { if (t.helperIds) t.helperIds.split(',').filter(Boolean).forEach(id => allHIds.add(id)); });
    const helperUsers = allHIds.size > 0 ? await this.prisma.user.findMany({ where: { id: { in: Array.from(allHIds) } }, select: { id: true, realName: true } }) : [];
    const helperNameMap = new Map(helperUsers.map(u => [u.id, u.realName]));

    const header = '工单号,标题,类型,优先级,状态,处理方案,区域,项目,设备编号,设备名称,设备位置,创建人,指派人,协助人,创建时间,完成时间';
    const rows = tickets.map((t) => [
      t.ticketNo,
      '"' + (t.title || '').replace(/"/g, '""') + '"',
      this.typeMap[t.type] || t.type,
      this.priorityMap[t.priority] || t.priority,
      this.statusMap[t.status] || t.status,
      t.solution ? '"' + t.solution.replace(/"/g, '""') + '"' : '',
      t.device?.category?.parent?.name || '', t.device?.category?.name || '', t.device?.code || '', t.device?.name || '', t.device?.location || '',
      t.creator?.realName || '', t.assignee?.realName || '',
      t.helperIds ? t.helperIds.split(',').filter(Boolean).map(id => helperNameMap.get(id) || id).join('+') : '',
      dayjs(t.createdAt).format('YYYY-MM-DD HH:mm'),
      t.completedAt ? dayjs(t.completedAt).format('YYYY-MM-DD HH:mm') : '',
    ].join(','));
    return [header, ...rows].join('\n');
  }

  async exportEmployeesCsv(range: string, startDate?: string, endDate?: string) {
    const data = await this.employeeReport(range, startDate, endDate);
    const header = '姓名,角色,部门,电话,分配工单数,创建工单数,协助工单数,已完成,处理中,待处理,紧急工单,完成率(%),平均处理时长(小时)';
    const rows = data.employees.map((e) => [
      e.realName, this.roleMap[e.role] || e.role, e.department || '', e.phone || '',
      e.totalAssigned, e.totalCreated, e.helpedCount, e.completed, e.inProgress, e.pending, e.urgent,
      e.completionRate, e.avgProcessHours,
    ].join(','));
    return [header, ...rows].join('\n');
  }
}
