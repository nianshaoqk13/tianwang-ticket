import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { EventsGateway } from '../common/events.gateway';
import * as dayjs from 'dayjs';

@Injectable()
export class TicketsService {
  private readonly logger = new Logger(TicketsService.name);

  constructor(
    private prisma: PrismaService,
    private events: EventsGateway,
  ) {}

  private genTicketNo() {
    return `TW${dayjs().format('YYYYMMDD')}${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  }

  // 同步设备状态
  private async syncDeviceStatus(deviceId: string) {
    if (!deviceId) return;
    const activeTicket = await this.prisma.ticket.findFirst({
      where: { deviceId, status: { in: ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_REVIEW', 'REOPENED'] } },
      orderBy: { createdAt: 'desc' },
    });
    let newStatus = 'ONLINE';
    if (activeTicket) {
      if (activeTicket.assigneeId && ['ASSIGNED', 'IN_PROGRESS', 'PENDING_REVIEW'].includes(activeTicket.status)) {
        newStatus = 'MAINTENANCE';
      } else {
        newStatus = 'FAULT';
      }
    }
    await this.prisma.device.update({ where: { id: deviceId }, data: { status: newStatus as any } });
    this.logger.log(`设备 ${deviceId} 状态同步为: ${newStatus}`);
  }

  async list(query: any, userId: string, userRole: string) {
    const { page = 1, pageSize = 20, status, priority, type, keyword, deviceId, assigneeId, startDate, endDate } = query;
    const where: any = {};

    if (userRole === 'TECHNICIAN') {
      where.OR = [{ creatorId: userId }, { assigneeId: userId }];
    }

    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (type) where.type = type;
    if (deviceId) where.deviceId = deviceId;
    if (assigneeId) where.assigneeId = assigneeId;
    if (keyword) {
      where.OR = [
        ...(where.OR || []),
        { title: { contains: keyword, mode: 'insensitive' } },
        { ticketNo: { contains: keyword, mode: 'insensitive' } },
      ];
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const skip = (Number(page) - 1) * Number(pageSize);
    const [list, total] = await Promise.all([
      this.prisma.ticket.findMany({
        where, skip, take: Number(pageSize),
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
        include: {
          creator: { select: { id: true, realName: true, phone: true } },
          assignee: { select: { id: true, realName: true, phone: true } },
          device: { select: { id: true, code: true, name: true, location: true, status: true } },
          _count: { select: { comments: true } },
        },
      }),
      this.prisma.ticket.count({ where }),
    ]);

    return { list, total, page: Number(page), pageSize: Number(pageSize) };
  }

  async detail(id: string) {
    return this.prisma.ticket.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, realName: true, phone: true, avatar: true } },
        assignee: { select: { id: true, realName: true, phone: true, avatar: true } },
        device: true,
        comments: { orderBy: { createdAt: 'desc' }, include: { user: { select: { id: true, realName: true, avatar: true } } } },
        attachments: true,
      },
    });
  }

  async create(data: any, userId: string) {
    const isNewBuild = data.type === 'NEW_BUILD';
    const ticket = await this.prisma.ticket.create({
      data: {
        ticketNo: this.genTicketNo(),
        title: data.title,
        description: data.description,
        type: data.type || 'FAULT_REPAIR',
        priority: data.priority || 'NORMAL',
        deviceId: data.deviceId,
        creatorId: userId,
        deadline: data.deadline ? new Date(data.deadline) : undefined,
        currentStep: isNewBuild ? 1 : 0,
        step1Status: isNewBuild ? 'pending' : null,
      },
      include: {
        creator: { select: { id: true, realName: true } },
        device: { select: { id: true, code: true, name: true, location: true } },
      },
    });

    await this.prisma.operationLog.create({
      data: { ticketId: ticket.id, userId, action: 'create', newValue: JSON.stringify({ status: ticket.status, priority: ticket.priority, type: ticket.type }) },
    });

    this.events.emitToAll('ticket:created', { ticketNo: ticket.ticketNo, title: ticket.title });

    // 设备状态联动
    if (data.deviceId) await this.syncDeviceStatus(data.deviceId);

    return ticket;
  }

  async update(id: string, data: any, userId: string) {
    const old = await this.prisma.ticket.findUnique({ where: { id } });
    const ticket = await this.prisma.ticket.update({
      where: { id },
      data: {
        title: data.title, description: data.description, type: data.type,
        priority: data.priority, deviceId: data.deviceId,
        deadline: data.deadline ? new Date(data.deadline) : undefined,
      },
    });

    await this.prisma.operationLog.create({
      data: { ticketId: id, userId, action: 'update', oldValue: JSON.stringify({ title: old.title }), newValue: JSON.stringify({ title: data.title }) },
    });

    if (data.deviceId !== old.deviceId) {
      if (old.deviceId) await this.syncDeviceStatus(old.deviceId);
      if (data.deviceId) await this.syncDeviceStatus(data.deviceId);
    }

    return ticket;
  }

  async assign(id: string, assigneeId: string, userId: string) {
    const ticket = await this.prisma.ticket.update({
      where: { id }, data: { assigneeId, status: 'ASSIGNED' },
      include: { assignee: { select: { id: true, realName: true, phone: true } }, device: { select: { id: true } } },
    });

    await this.prisma.operationLog.create({
      data: { ticketId: id, userId, action: 'assign', newValue: 'ASSIGNED', remark: `指派给 ${ticket.assignee?.realName}` },
    });

    this.events.emitToUser(assigneeId, 'ticket:assigned', { ticketNo: ticket.ticketNo, title: ticket.title });

    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);
    return ticket;
  }

  async start(id: string, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (ticket.assigneeId !== userId) throw new Error('只有被指派人才能开始处理');

    const updated = await this.prisma.ticket.update({
      where: { id }, data: { status: 'IN_PROGRESS', startedAt: new Date() },
    });
    await this.prisma.operationLog.create({ data: { ticketId: id, userId, action: 'start', oldValue: 'ASSIGNED', newValue: 'IN_PROGRESS' } });

    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);
    return updated;
  }

  async complete(id: string, data: any, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (ticket.assigneeId !== userId) throw new Error('只有被指派人才能提交完成');

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: {
        status: 'PENDING_REVIEW', solution: data.solution, resultRemark: data.resultRemark,
        workLongitude: data.longitude, workLatitude: data.latitude, completedAt: new Date(),
      },
    });

    await this.prisma.operationLog.create({
      data: { ticketId: id, userId, action: 'complete', oldValue: 'IN_PROGRESS', newValue: 'PENDING_REVIEW', remark: data.solution },
    });
    return updated;
  }

  async close(id: string, userId: string) {
    const ticket = await this.prisma.ticket.update({
      where: { id },
      data: { status: 'CLOSED', closedAt: new Date() },
      include: { device: { select: { id: true } } },
    });

    await this.prisma.operationLog.create({ data: { ticketId: id, userId, action: 'close', oldValue: 'PENDING_REVIEW', newValue: 'CLOSED' } });

    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);
    return ticket;
  }

  async reopen(id: string, reason: string, userId: string) {
    const ticket = await this.prisma.ticket.update({
      where: { id },
      data: { status: 'REOPENED', solution: null, completedAt: null },
      include: { device: { select: { id: true } } },
    });

    await this.prisma.operationLog.create({ data: { ticketId: id, userId, action: 'reopen', oldValue: 'CLOSED', newValue: 'REOPENED', remark: reason } });

    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);
    return ticket;
  }

  async addComment(id: string, data: any, userId: string) {
    const comment = await this.prisma.ticketComment.create({
      data: { ticketId: id, userId, content: data.content, images: data.images },
      include: { user: { select: { id: true, realName: true, avatar: true } } },
    });
    return comment;
  }

  async getLogs(id: string) {
    return this.prisma.operationLog.findMany({
      where: { ticketId: id },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { realName: true } } },
    });
  }

  // ========== 建设工单4步流程 ==========

  async completeStep(id: string, step: number, data: any, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new Error('工单不存在');
    if (ticket.type !== 'NEW_BUILD') throw new Error('仅建设工单支持步骤流程');
    if (ticket.assigneeId !== userId) throw new Error('只有被指派人才能操作');
    if (step !== ticket.currentStep) throw new Error(`当前应操作第${ticket.currentStep}步`);

    const now = new Date();
    const updateData: any = {};

    switch (step) {
      case 1:
        updateData.step1Status = data.status; // completed 或 skipped
        updateData.step1Remark = data.remark || '';
        updateData.step1Photos = data.photos ? JSON.stringify(data.photos) : null;
        updateData.step1At = now;
        updateData.currentStep = 2;
        updateData.step2Status = 'pending';
        break;

      case 2:
        updateData.step2Status = 'completed';
        updateData.step2CableMeters = data.cableMeters ? parseFloat(data.cableMeters) : null;
        updateData.step2PowerType = data.powerType;
        updateData.step2MeterNo = data.meterNo || null;
        updateData.step2ContactName = data.contactName || null;
        updateData.step2ContactPhone = data.contactPhone || null;
        updateData.step2Remark = data.remark || '';
        updateData.step2Photos = data.photos ? JSON.stringify(data.photos) : null;
        updateData.step2At = now;
        updateData.currentStep = 3;
        updateData.step3Status = 'pending';

        // 同步到设备详情
        if (ticket.deviceId) {
          await this.prisma.device.update({
            where: { id: ticket.deviceId },
            data: {
              cableMeters: data.cableMeters ? parseFloat(data.cableMeters) : undefined,
              powerType: data.powerType,
              meterNo: data.meterNo,
              contactName: data.contactName,
              contactPhone: data.contactPhone,
            },
          });
        }
        break;

      case 3:
        updateData.step3Status = data.status; // completed 或 skipped
        updateData.step3Photos = data.photos ? JSON.stringify(data.photos) : null;
        updateData.step3At = now;
        updateData.currentStep = 4;
        updateData.step4Status = 'pending';

        if (ticket.deviceId && data.status === 'completed') {
          await this.prisma.device.update({
            where: { id: ticket.deviceId },
            data: { poleInstalled: true },
          });
        }
        break;

      case 4:
        updateData.step4Status = 'completed';
        updateData.step4IpAddress = data.ipAddress;
        updateData.step4Photos = data.photos ? JSON.stringify(data.photos) : null;
        updateData.step4At = now;
        updateData.currentStep = 0; // 全部完成

        // 同步IP到设备
        if (ticket.deviceId && data.ipAddress) {
          await this.prisma.device.update({
            where: { id: ticket.deviceId },
            data: { ipAddress: data.ipAddress },
          });
        }
        break;
    }

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: updateData,
    });

    await this.prisma.operationLog.create({
      data: {
        ticketId: id, userId, action: `step${step}_complete`,
        newValue: JSON.stringify({ step, status: updateData[`step${step}Status`] }),
      },
    });

    return updated;
  }
}
