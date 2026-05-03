import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { EventsGateway } from '../common/events.gateway';
import { NotifyService } from '../common/notify.service';
import * as dayjs from 'dayjs';

@Injectable()
export class TicketsService {
  private readonly logger = new Logger(TicketsService.name);

  constructor(
    private prisma: PrismaService,
    private events: EventsGateway,
    private notify: NotifyService,
  ) {}

  private genTicketNo() {
    const { randomBytes } = require('crypto');
    return `TW${dayjs().format('YYYYMMDD')}${randomBytes(4).toString('hex').toUpperCase()}`;
  }

  // 同步设备状态
  private async syncDeviceStatus(deviceId: string) {
    if (!deviceId) return;
    // 查找未关闭的非建设工单
    const faultTicket = await this.prisma.ticket.findFirst({
      where: { deviceId, status: { notIn: ['CLOSED', 'COMPLETED'] }, type: { not: 'NEW_BUILD' } },
      select: { id: true },
    });
    // 查找未关闭的建设工单
    const buildTicket = await this.prisma.ticket.findFirst({
      where: { deviceId, status: { notIn: ['CLOSED', 'COMPLETED'] }, type: 'NEW_BUILD' },
      select: { id: true },
    });
    let newStatus = 'ONLINE';
    if (faultTicket) {
      newStatus = 'FAULT';
    } else if (buildTicket) {
      newStatus = 'OFFLINE';  // 待新建
    }
    await this.prisma.device.update({ where: { id: deviceId }, data: { status: newStatus as any } });
    this.logger.log(`设备 ${deviceId} 状态同步为: ${newStatus}`);
  }


  // 检查用户是否可以操作工单（本人/组长/同组成员）
  private async canOperateTicket(userId: string, assigneeId: string | null): Promise<boolean> {
    if (!assigneeId) return true; // 未指派的工单谁都能操作
    if (userId === assigneeId) return true; // 指派人自己

    // 检查用户是否是组长（组长可以操作组员的工单）
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { teamId: true } });
    if (user?.teamId) {
      const team = await this.prisma.team.findUnique({ where: { id: user.teamId }, select: { leaderId: true } });
      if (team) {
        // 用户是组长 → 可以操作任何组员的工单
        if (team.leaderId === userId) {
          const assignee = await this.prisma.user.findUnique({ where: { id: assigneeId }, select: { teamId: true } });
          if (assignee?.teamId === user.teamId) return true;
        }
        // 用户是组员 → 只能操作组长的工单
        if (assigneeId === team.leaderId) return true;
      }
    }

    return false;
  }

  async list(query: any, userId: string, userRole: string) {
    const { page = 1, pageSize = 20, status, priority, type, keyword, deviceId, assigneeId, startDate, endDate } = query;
    const where: any = {};

    if (userRole === 'TECHNICIAN') {
      // 技术员：看自己的 + 组长的 + 未指派的工单
      const orConditions: any[] = [
        { creatorId: userId },
        { assigneeId: userId },
        { assigneeId: null },  // 未指派的工单所有技术员都能看到
      ];
      // 查找组长，共享组长的工单
      const currentUser = await this.prisma.user.findUnique({ where: { id: userId }, select: { teamId: true } });
      if (currentUser?.teamId) {
        const team = await this.prisma.team.findUnique({ where: { id: currentUser.teamId }, select: { leaderId: true, members: { select: { id: true } } } });
        if (team) {
          // 如果用户是组长，可以看到所有组员的工单
          if (team.leaderId === userId) {
            const memberIds = team.members.filter(m => m.id !== userId).map(m => m.id);
            if (memberIds.length > 0) {
              orConditions.push({ assigneeId: { in: memberIds } });
              orConditions.push({ creatorId: { in: memberIds } });
            }
          } else {
            // 如果用户是组员，只能看组长的工单
            orConditions.push({ assigneeId: team.leaderId });
            orConditions.push({ creatorId: team.leaderId });
          }
        }
      }
      where.OR = orConditions;
    }

    if (status) where.status = status;
    if (query.claimable === '1') {
      where.status = 'PENDING';
      // 不限制 creatorId，让技术员看到所有可接单的工单
    }
    if (priority) where.priority = priority;
    if (type) where.type = type;
    if (deviceId) where.deviceId = deviceId;
    if (assigneeId) where.assigneeId = assigneeId;
    if (query.creatorOrAssignee) {
      // Filter: tickets created by me OR assigned to me
      const uid = query.creatorOrAssignee;
      const baseOR = where.OR || [];
      where.AND = [
        ...(where.AND || []),
        { OR: [...baseOR.length ? baseOR.map(c => ({ AND: [c] })) : [], { creatorId: uid }, { assigneeId: uid }] },
      ];
      delete where.OR;
    }
    if (keyword) {
      const keywordOR = [
        { title: { contains: keyword, mode: 'insensitive' } },
        { ticketNo: { contains: keyword, mode: 'insensitive' } },
      ];
      if (where.OR) {
        where.AND = [{ OR: where.OR }, { OR: keywordOR }];
        delete where.OR;
      } else {
        where.OR = keywordOR;
      }
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate + 'T00:00:00');
      if (endDate) where.createdAt.lte = new Date(endDate + 'T23:59:59.999');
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
    // description 非空兜底（Prisma schema 要求非空）
    if (!data.description) data.description = '';
    // 检查同设备是否有在途工单（任何类型）
    if (data.deviceId) {
      const activeTicket = await this.prisma.ticket.findFirst({
        where: {
          deviceId: data.deviceId,
          status: { notIn: ['CLOSED', 'COMPLETED'] },
        },
        select: { id: true, ticketNo: true, title: true, status: true },
      });
      if (activeTicket) {
        throw new Error(`该设备有在途工单 ${activeTicket.ticketNo}（${activeTicket.title}，状态：${activeTicket.status}），请先完成后再新建`);
      }
    }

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
        assigneeId: data.assigneeId || null,
        deadline: data.deadline ? new Date(data.deadline) : undefined,
        status: data.assigneeId ? 'ASSIGNED' : 'PENDING',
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

    // 企业微信通知（异步，不阻塞主流程）
    this.notify.notifyTicketCreated(ticket).catch(e => this.logger.error('notify error:', e));

    // 保存照片附件
    if (data.photos && Array.isArray(data.photos) && data.photos.length > 0) {
      for (const url of data.photos) {
        await this.prisma.ticketAttachment.create({
          data: { ticketId: ticket.id, fileName: url.split('/').pop(), filePath: url, fileSize: 0, fileType: 'image', uploadedBy: userId },
        });
      }
    }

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
        solution: data.solution !== undefined ? data.solution : undefined,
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
    if (!(await this.canOperateTicket(userId, ticket.assigneeId))) throw new Error('只有被指派人或同组成员（组长/组员）才能开始处理');

    // 建设工单：开始处理后进入步骤流程，但不改变状态（保持ASSIGNED）
    // 普通工单：进入IN_PROGRESS
    const updateData: any = { startedAt: new Date() };
    if (ticket.type !== 'NEW_BUILD') {
      updateData.status = 'IN_PROGRESS';
    }

    const updated = await this.prisma.ticket.update({
      where: { id }, data: updateData,
    });
    await this.prisma.operationLog.create({ data: { ticketId: id, userId, action: 'start', oldValue: 'ASSIGNED', newValue: updateData.status || 'ASSIGNED' } });

    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);
    return updated;
  }

  async complete(id: string, data: any, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new Error('工单不存在');
    if (!(await this.canOperateTicket(userId, ticket.assigneeId))) throw new Error('只有被指派人或同组成员（组长/组员）才能提交完成');
    if (ticket.type === 'NEW_BUILD') throw new Error('建设工单请通过步骤流程完成');
    if (!['IN_PROGRESS', 'ASSIGNED'].includes(ticket.status)) throw new Error('工单状态不允许提交完成');

    // 链路问题 → LINK_PENDING，不关闭
    const isLinkIssue = (data.solution || '').includes('链路');
    const newStatus = isLinkIssue ? 'LINK_PENDING' : 'CLOSED';
    const updated = await this.prisma.ticket.update({
      where: { id },
      data: {
        status: newStatus, solution: data.solution, resultRemark: data.resultRemark,
        closedAt: isLinkIssue ? null : new Date(),
        workLongitude: data.longitude, workLatitude: data.latitude, completedAt: new Date(),
      },
    });

    // 保存照片附件
    if (data.photos && Array.isArray(data.photos) && data.photos.length > 0) {
      for (const url of data.photos) {
        await this.prisma.ticketAttachment.create({
          data: { ticketId: id, fileName: url.split('/').pop(), filePath: url, fileSize: 0, fileType: 'image', uploadedBy: userId },
        });
      }
    }

    await this.prisma.operationLog.create({
      data: { ticketId: id, userId, action: 'complete', oldValue: 'IN_PROGRESS', newValue: newStatus, remark: data.solution },
    });

    // 同步设备状态（工单完成后设备恢复在线）
    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);

    // 企业微信通知（完成也视为关闭）
    if (newStatus === 'CLOSED') {
      const fullTicket = await this.prisma.ticket.findUnique({
        where: { id },
        include: { assignee: { select: { realName: true } }, device: { select: { name: true, code: true } } },
      });
      const completedByUser = await this.prisma.user.findUnique({ where: { id: userId }, select: { realName: true } });
      if (fullTicket) this.notify.notifyTicketClosed(fullTicket, completedByUser?.realName).catch(e => this.logger.error('notify error:', e));
    }

    return updated;
  }

  async close(id: string, userId: string, remark?: string) {
    const old = await this.prisma.ticket.findUnique({ where: { id }, select: { status: true } });
    if (!old) throw new Error('工单不存在');
    if (old.status === 'CLOSED') throw new Error('工单已关闭');
    if (old.status === 'LINK_PENDING') throw new Error('链路工单请使用「确认链路恢复」关闭');

    const ticket = await this.prisma.ticket.update({
      where: { id },
      data: { status: 'CLOSED', closedAt: new Date(), resultRemark: remark || null },
      include: { device: { select: { id: true } } },
    });

    await this.prisma.operationLog.create({ data: { ticketId: id, userId, action: 'close', oldValue: old.status, newValue: 'CLOSED', remark: remark || '管理员手动关闭' } });

    // 企业微信通知
    const closedByUser = await this.prisma.user.findUnique({ where: { id: userId }, select: { realName: true } });
    const fullTicket = await this.prisma.ticket.findUnique({
      where: { id },
      include: { assignee: { select: { realName: true } }, device: { select: { name: true, code: true } } },
    });
    if (fullTicket) this.notify.notifyTicketClosed(fullTicket, closedByUser?.realName).catch(e => this.logger.error('notify error:', e));

    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);
    return ticket;
  }

  async confirmLink(id: string, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new Error('工单不存在');
    if (ticket.status !== 'LINK_PENDING') throw new Error('该工单不是链路待恢复状态');

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: { status: 'CLOSED', closedAt: new Date(), resultRemark: (ticket.resultRemark || '') + ' | 链路已恢复' },
      include: { device: { select: { id: true } } },
    });

    await this.prisma.operationLog.create({
      data: { ticketId: id, userId, action: 'confirmLink', oldValue: 'LINK_PENDING', newValue: 'CLOSED', remark: '确认链路恢复' },
    });

    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);
    return updated;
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

  // ========== 自主接单 ==========
  async claim(id: string, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new Error('工单不存在');
    if (ticket.status !== 'PENDING') throw new Error('该工单已被接单或不可接单');

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: { assigneeId: userId, status: 'ASSIGNED' },
      include: { assignee: { select: { id: true, realName: true, phone: true } } },
    });

    await this.prisma.operationLog.create({
      data: { ticketId: id, userId, action: 'claim', oldValue: 'PENDING', newValue: 'ASSIGNED', remark: '自主接单' },
    });

    this.events.emitToAll('ticket:claimed', { ticketNo: updated.ticketNo, title: updated.title, assignee: updated.assignee?.realName });

    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);
    return updated;
  }

  // ========== 转单 ==========
  async transfer(id: string, newAssigneeId: string, reason: string, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: { assignee: { select: { realName: true } } },
    });
    if (!ticket) throw new Error('工单不存在');
    if (!['ASSIGNED', 'IN_PROGRESS'].includes(ticket.status)) throw new Error('只有已指派或处理中的工单才能转单');
    if (ticket.assigneeId === newAssigneeId) throw new Error('不能转给自己');

    const newAssignee = await this.prisma.user.findUnique({ where: { id: newAssigneeId } });
    if (!newAssignee) throw new Error('目标用户不存在');

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: { assigneeId: newAssigneeId, status: 'ASSIGNED' },
      include: {
        assignee: { select: { id: true, realName: true, phone: true } },
        device: { select: { id: true } },
      },
    });

    const oldName = ticket.assignee?.realName || '未知';
    await this.prisma.operationLog.create({
      data: {
        ticketId: id, userId, action: 'transfer',
        oldValue: oldName, newValue: newAssignee.realName,
        remark: reason ? `转单原因: ${reason}` : `从 ${oldName} 转给 ${newAssignee.realName}`,
      },
    });

    this.events.emitToUser(newAssigneeId, 'ticket:assigned', { ticketNo: ticket.ticketNo, title: ticket.title, message: `有工单转交给你` });

    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);
    return updated;
  }

  // ========== 建设工单4步流程 ==========

  // ========== 批量接单 ==========
  async batchClaim(ids: string[], userId: string) {
    const results = { success: 0, failed: 0, errors: [] as string[] };
    
    for (const id of ids) {
      try {
        const ticket = await this.prisma.ticket.findUnique({ where: { id } });
        if (!ticket) { results.failed++; results.errors.push(id + ': 工单不存在'); continue; }
        if (ticket.status !== 'PENDING') { results.failed++; results.errors.push(id + ': ' + ticket.ticketNo + ' 已被接单'); continue; }
        
        await this.prisma.ticket.update({
          where: { id },
          data: { assigneeId: userId, status: 'ASSIGNED' },
        });
        
        await this.prisma.operationLog.create({
          data: { ticketId: id, userId, action: 'BATCH_CLAIM', remark: '批量接单' },
        });
        
        if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);
        results.success++;
      } catch (e: any) {
        results.failed++;
        results.errors.push(id + ': ' + e.message);
      }
    }
    
    this.logger.log('批量接单: 成功 ' + results.success + ', 失败 ' + results.failed);
    return results;
  }

  // ========== AI 智能建议 ==========
  async suggestTicket(description: string) {
    const desc = description.toLowerCase();
    
    // 类型推断
    let type = 'FAULT_REPAIR';
    const typeRules: [string[], string][] = [
      [['故障', '坏了', '不工作', '黑屏', '花屏', '模糊', '看不清', '没画面', '离线', '断线'], 'FAULT_REPAIR'],
      [['维护', '保养', '巡检', '检查', '清洗', '调整'], 'REGULAR_MAINT'],
      [['紧急', '马上', '立即', '尽快', 'urgent'], 'EMERGENCY'],
      [['升级', '更新', '改造', '换', '替换'], 'UPGRADE'],
      [['新建', '安装', '建设', '装', '新增', '加装'], 'NEW_BUILD'],
    ];
    for (const [keywords, t] of typeRules) {
      if (keywords.some(k => desc.includes(k))) { type = t; break; }
    }
    
    // 优先级推断
    let priority = 'NORMAL';
    const priorityRules: [string[], string][] = [
      [['紧急', '马上', '立即', '尽快', '严重', '大面积', '全部'], 'URGENT'],
      [['重要', '关键', '主要', '核心'], 'HIGH'],
      [['一般', '普通', '例行', '常规'], 'NORMAL'],
      [['轻微', '偶尔', '小问题', '不急'], 'LOW'],
    ];
    for (const [keywords, p] of priorityRules) {
      if (keywords.some(k => desc.includes(k))) { priority = p; break; }
    }
    
    // 设备匹配（模糊搜索）
    let matchedDevices: any[] = [];
    if (description.length >= 2) {
      matchedDevices = await this.prisma.device.findMany({
        where: {
          OR: [
            { name: { contains: description, mode: 'insensitive' } },
            { location: { contains: description, mode: 'insensitive' } },
            { code: { contains: description, mode: 'insensitive' } },
          ],
        },
        select: { id: true, code: true, name: true, location: true, status: true, longitude: true, latitude: true },
        take: 5,
      });
    }
    
    // 推荐处理人（负载 + 位置 proximity）
    const technicians = await this.prisma.user.findMany({
      where: { role: 'TECHNICIAN', isActive: true },
      select: { id: true, username: true, realName: true },
    });
    
    // 获取目标设备经纬度（从匹配到的设备或描述中提取）
    let targetLng: number | null = null;
    let targetLat: number | null = null;
    if (matchedDevices.length > 0 && matchedDevices[0].longitude) {
      targetLng = matchedDevices[0].longitude;
      targetLat = matchedDevices[0].latitude;
    }

    const techLoads = await Promise.all(
      technicians.map(async (t: any) => {
        const count = await this.prisma.ticket.count({
          where: { assigneeId: t.id, status: { in: ['ASSIGNED', 'IN_PROGRESS'] } },
        });
        
        // 获取该技术员最近一次完成工单的位置
        let lastLng: number | null = null;
        let lastLat: number | null = null;
        if (targetLng && targetLat) {
          const lastTicket = await this.prisma.ticket.findFirst({
            where: {
              assigneeId: t.id,
              status: 'CLOSED',
              workLongitude: { not: null },
              workLatitude: { not: null },
            },
            orderBy: { closedAt: 'desc' },
            select: { workLongitude: true, workLatitude: true },
          });
          if (lastTicket) {
            lastLng = lastTicket.workLongitude;
            lastLat = lastTicket.workLatitude;
          }
        }
        
        // 计算距离（Haversine，单位 km）
        let distanceKm: number | null = null;
        if (targetLng && targetLat && lastLng && lastLat) {
          const R = 6371;
          const dLat = (lastLat - targetLat) * Math.PI / 180;
          const dLng = (lastLng - targetLng) * Math.PI / 180;
          const a = Math.sin(dLat/2)**2 + Math.cos(targetLat*Math.PI/180) * Math.cos(lastLat*Math.PI/180) * Math.sin(dLng/2)**2;
          distanceKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        }
        
        return { ...t, activeTickets: count, distanceKm };
      }),
    );
    
    // 综合评分：负载权重 0.6 + 距离权重 0.4（无距离数据时仅按负载）
    const maxLoad = Math.max(...techLoads.map(t => t.activeTickets), 1);
    const hasDistance = targetLng && targetLat;
    
    if (hasDistance) {
      const maxDist = Math.max(...techLoads.map(t => t.distanceKm || 0), 1);
      techLoads.forEach((t: any) => {
        const loadScore = 1 - (t.activeTickets / maxLoad);  // 负载越低分越高
        const distScore = t.distanceKm !== null ? 1 - (t.distanceKm / maxDist) : 0.5;  // 距离越近分越高
        t.score = loadScore * 0.6 + distScore * 0.4;
      });
      techLoads.sort((a: any, b: any) => (b.score || 0) - (a.score || 0));
    } else {
      techLoads.sort((a: any, b: any) => a.activeTickets - b.activeTickets);
    }
    
    return {
      type,
      priority,
      matchedDevices,
      suggestedAssignee: techLoads.length > 0 ? techLoads[0] : null,
      allTechnicians: techLoads,
      locationHint: hasDistance ? '已根据设备位置就近推荐' : null,
      yesterdayTickets: [],
    };
  }

  // ========== 查找昨日同一设备的已关闭工单 ==========
  async findYesterdayTickets(deviceId: string) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    return this.prisma.ticket.findMany({
      where: {
        deviceId,
        status: 'CLOSED',
        closedAt: { gte: yesterday, lt: todayStart },
      },
      orderBy: { closedAt: 'desc' },
      select: { id: true, ticketNo: true, title: true, description: true, solution: true, closedAt: true },
      take: 5,
    });
  }

  // ========== 智能搜索（自然语言解析）==========
  private parseSmartQuery(keyword: string) {
    const q = keyword.toLowerCase();
    const filters: any = {};
    
    // 状态关键词
    const statusMap: Record<string, string> = {
      '待处理': 'PENDING', '待接单': 'PENDING', '未指派': 'PENDING',
      '已指派': 'ASSIGNED', '处理中': 'IN_PROGRESS', '进行中': 'IN_PROGRESS',
      '已完成': 'COMPLETED', '已关闭': 'CLOSED', '已完结': 'CLOSED',
    };
    for (const [k, v] of Object.entries(statusMap)) {
      if (q.includes(k)) { filters.status = v; break; }
    }
    
    // 类型关键词
    const typeMap: Record<string, string> = {
      '故障': 'FAULT_REPAIR', '维修': 'FAULT_REPAIR',
      '维护': 'REGULAR_MAINT', '巡检': 'INSPECTION',
      '紧急': 'EMERGENCY', '升级': 'UPGRADE',
      '新建': 'NEW_BUILD', '建设': 'NEW_BUILD',
    };
    for (const [k, v] of Object.entries(typeMap)) {
      if (q.includes(k)) { filters.type = v; break; }
    }
    
    // 优先级关键词
    if (q.includes('紧急') || q.includes('urgent')) filters.priority = 'URGENT';
    else if (q.includes('高优先') || q.includes('重要')) filters.priority = 'HIGH';
    
    return filters;
}

  async completeStep(id: string, step: number, data: any, userId: string) {
    this.logger.log(`[completeStep] step=${step}, userId=${userId}, data=${JSON.stringify(data)}`);
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new Error('工单不存在');
    if (ticket.type !== 'NEW_BUILD') throw new Error('仅建设工单支持步骤流程');
    if (!(await this.canOperateTicket(userId, ticket.assigneeId))) throw new Error('只有被指派人或同组成员（组长/组员）才能操作');
    // 支持编辑历史步骤（step < currentStep）或完成当前步骤（step === currentStep）
    const isEdit = step < ticket.currentStep;
    if (step > ticket.currentStep) throw new Error(`当前应操作第${ticket.currentStep}步`);

    // 校验：data 不能为空（编辑模式和新建模式都需要）
    const hasAny = data.status || data.remark || data.photos?.length ||
      data.bracketLength1 || data.bracketLength2 || data.bracketLength3 ||
      data.flangeType || data.boxDirection || data.cableMeters || data.powerType ||
      data.meterNo || data.contactName || data.contactPhone || data.poleType ||
      data.poleCircumference || data.armLength || data.ipAddress;
    if (!hasAny) {
      throw new Error('请填写信息或拍照后再保存');
    }

    this.logger.log(`[completeStep] isEdit=${isEdit}, currentStep=${ticket.currentStep}, data.status=${data.status}, data.remark=${data.remark}`);

    const now = new Date();
    const updateData: any = {};

    switch (step) {
      case 1:
        // 始终保存状态（默认 completed）
        updateData.step1Status = data.status || 'completed';
        if (!isEdit || data.remark !== undefined) updateData.step1Remark = data.remark || '';
        if (!isEdit || data.bracketLength1) updateData.step1BracketLength1 = data.bracketLength1 ? parseFloat(data.bracketLength1) : (isEdit ? undefined : null);
        if (!isEdit || data.bracketLength2) updateData.step1BracketLength2 = data.bracketLength2 ? parseFloat(data.bracketLength2) : (isEdit ? undefined : null);
        if (!isEdit || data.bracketLength3) updateData.step1BracketLength3 = data.bracketLength3 ? parseFloat(data.bracketLength3) : (isEdit ? undefined : null);
        if (!isEdit || data.flangeType) updateData.step1FlangeType = data.flangeType || (isEdit ? undefined : null);
        if (!isEdit || data.boxDirection) updateData.step1BoxDirection = data.boxDirection || (isEdit ? undefined : null);
        // 编辑模式：合并照片（保留旧的+追加新的）
        if (isEdit && data.photos && data.photos.length > 0) {
          const oldPhotos = ticket.step1Photos ? JSON.parse(ticket.step1Photos) : [];
          updateData.step1Photos = JSON.stringify([...oldPhotos, ...data.photos]);
        } else if (!isEdit) {
          updateData.step1Photos = data.photos ? JSON.stringify(data.photos) : null;
        }
        if (!isEdit) updateData.step1At = now;
        if (!isEdit) {
          updateData.currentStep = 2;
          updateData.step2Status = 'pending';
        }
        break;

      case 2:
        updateData.step2Status = 'completed';
        if (!isEdit || data.cableMeters) updateData.step2CableMeters = data.cableMeters ? parseFloat(data.cableMeters) : (isEdit ? undefined : null);
        if (!isEdit || data.powerType) updateData.step2PowerType = data.powerType;
        if (!isEdit || data.meterNo) updateData.step2MeterNo = data.meterNo || (isEdit ? undefined : null);
        if (!isEdit || data.contactName) updateData.step2ContactName = data.contactName || (isEdit ? undefined : null);
        if (!isEdit || data.contactPhone) updateData.step2ContactPhone = data.contactPhone || (isEdit ? undefined : null);
        if (!isEdit || data.remark !== undefined) updateData.step2Remark = data.remark || '';
        if (isEdit && data.photos && data.photos.length > 0) {
          const oldPhotos = ticket.step2Photos ? JSON.parse(ticket.step2Photos) : [];
          updateData.step2Photos = JSON.stringify([...oldPhotos, ...data.photos]);
        } else if (!isEdit) {
          updateData.step2Photos = data.photos ? JSON.stringify(data.photos) : null;
        }
        if (!isEdit) updateData.step2At = now;
        if (!isEdit) {
          updateData.currentStep = 3;
          updateData.step3Status = 'pending';
        }

        // 同步到设备详情
        if (ticket.deviceId) {
          const deviceData: any = {};
          if (data.cableMeters) deviceData.cableMeters = parseFloat(data.cableMeters);
          if (data.powerType) deviceData.powerType = data.powerType;
          if (data.meterNo) deviceData.meterNo = data.meterNo;
          if (data.contactName) deviceData.contactName = data.contactName;
          if (data.contactPhone) deviceData.contactPhone = data.contactPhone;
          if (data.photos && data.photos.length > 0) deviceData.powerPhoto = data.photos[0];
          if (Object.keys(deviceData).length > 0) {
            await this.prisma.device.update({ where: { id: ticket.deviceId }, data: deviceData });
          }
        }
        break;

      case 3:
        if (!isEdit || data.status) updateData.step3Status = data.status || 'completed';
        if (!isEdit || data.remark !== undefined) updateData.step3Remark = data.remark || '';
        if (!isEdit || data.poleType) updateData.step3PoleType = data.poleType || (isEdit ? undefined : null);
        if (!isEdit || data.poleCircumference) updateData.step3PoleCircumference = data.poleCircumference ? parseFloat(data.poleCircumference) : (isEdit ? undefined : null);
        if (!isEdit || data.armLength) updateData.step3ArmLength = data.armLength ? parseFloat(data.armLength) : (isEdit ? undefined : null);
        if (isEdit && data.photos && data.photos.length > 0) {
          const oldPhotos = ticket.step3Photos ? JSON.parse(ticket.step3Photos) : [];
          updateData.step3Photos = JSON.stringify([...oldPhotos, ...data.photos]);
        } else if (!isEdit) {
          updateData.step3Photos = data.photos ? JSON.stringify(data.photos) : null;
        }
        if (!isEdit) updateData.step3At = now;
        if (!isEdit) {
          updateData.currentStep = 4;
          updateData.step4Status = 'pending';
        }

        if (ticket.deviceId && data.status === 'completed') {
          await this.prisma.device.update({
            where: { id: ticket.deviceId },
            data: { poleInstalled: true },
          });
        }
        break;

      case 4:
        updateData.step4Status = 'completed';
        if (!isEdit || data.ipAddress) updateData.step4IpAddress = data.ipAddress;
        if (isEdit && data.photos && data.photos.length > 0) {
          const oldPhotos = ticket.step4Photos ? JSON.parse(ticket.step4Photos) : [];
          updateData.step4Photos = JSON.stringify([...oldPhotos, ...data.photos]);
        } else if (!isEdit) {
          updateData.step4Photos = data.photos ? JSON.stringify(data.photos) : null;
        }
        if (!isEdit) updateData.step4At = now;
        if (!isEdit) {
          updateData.currentStep = 0; // 全部完成
          updateData.status = 'CLOSED'; updateData.closedAt = new Date();
          updateData.completedAt = new Date();
        }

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
        ticketId: id, userId, action: isEdit ? `step${step}_edit` : `step${step}_complete`,
        newValue: JSON.stringify({ step, status: updateData[`step${step}Status`], isEdit }),
      },
    });

    // 同步设备状态（建设工单完成或步骤变更后）
    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);

    return updated;
  }




  // ========== 重置建设工单步骤（删除该步数据，回退到上一步） ==========
  async resetStep(id: string, step: number, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new Error('工单不存在');
    if (ticket.type !== 'NEW_BUILD') throw new Error('仅建设工单支持步骤流程');
    if (!(await this.canOperateTicket(userId, ticket.assigneeId))) throw new Error('只有被指派人或同组成员（组长/组员）才能操作');
    if (step < 2 || step > 4) throw new Error('步骤范围 2-4');
    if (step > ticket.currentStep && ticket.currentStep !== 0) throw new Error('不能删除未开始的步骤');

    const prevStep = step - 1;
    const updateData: any = {};
    updateData.currentStep = prevStep;

    // 清除该步骤的数据
    if (step === 2) {
      updateData.step2Status = null;
      updateData.step2CableMeters = null;
      updateData.step2PowerType = null;
      updateData.step2MeterNo = null;
      updateData.step2ContactName = null;
      updateData.step2ContactPhone = null;
      updateData.step2Remark = null;
      updateData.step2Photos = null;
      updateData.step2At = null;
    } else if (step === 3) {
      updateData.step3Status = null;
      updateData.step3PoleType = null;
      updateData.step3PoleCircumference = null;
      updateData.step3ArmLength = null;
      updateData.step3Remark = null;
      updateData.step3Photos = null;
      updateData.step3At = null;
      if (ticket.deviceId) {
        await this.prisma.device.update({ where: { id: ticket.deviceId }, data: { poleInstalled: false } });
      }
    } else if (step === 4) {
      updateData.step4Status = null;
      updateData.step4IpAddress = null;
      updateData.step4Photos = null;
      updateData.step4At = null;
      updateData.status = 'IN_PROGRESS';
      updateData.closedAt = null;
      updateData.completedAt = null;
    }

    // 设置上一步为 pending（可编辑）
    if (prevStep === 1) updateData.step1Status = 'pending';
    if (prevStep === 2) updateData.step2Status = 'pending';
    if (prevStep === 3) updateData.step3Status = 'pending';
    if (prevStep === 4) updateData.step4Status = 'pending';

    const updated = await this.prisma.ticket.update({ where: { id }, data: updateData });

    await this.prisma.operationLog.create({
      data: { ticketId: id, userId, action: `step${step}_reset`, newValue: JSON.stringify({ step, resetTo: prevStep }) },
    });

    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);
    return updated;
  }

  // ========== CSV 批量导入工单 ==========
  private parseCsvRows(csvContent: string): string[][] {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentField = '';
    let inQuotes = false;
    for (let i = 0; i < csvContent.length; i++) {
      const ch = csvContent[i];
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < csvContent.length && csvContent[i + 1] === '"') { currentField += '"'; i++; }
          else inQuotes = false;
        } else currentField += ch;
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === ',') { currentRow.push(currentField); currentField = ''; }
        else if (ch === '\n' || ch === '\r') {
          if (ch === '\r' && i + 1 < csvContent.length && csvContent[i + 1] === '\n') i++;
          currentRow.push(currentField); currentField = '';
          if (currentRow.some(f => f.trim())) rows.push(currentRow);
          currentRow = [];
        } else currentField += ch;
      }
    }
    currentRow.push(currentField);
    if (currentRow.some(f => f.trim())) rows.push(currentRow);
    return rows;
  }

  generateTicketCsvTemplate(): string {
    const header = '设备编号,工单标题,工单类型,优先级,问题描述,负责人';
    const ex1 = '88121,体育公园球机2故障维修,FAULT_REPAIR,NORMAL,球机画面模糊需维修,tech01';
    const ex2 = '88020,龙城名都外球机定期维护,REGULAR_MAINT,LOW,季度巡检维护,tech01';
    const ex3 = '88021,建华路人脸识别设备升级,UPGRADE,HIGH,固件升级到最新版本,manager';
    const note1 = '# 工单类型: FAULT_REPAIR(故障维修) REGULAR_MAINT(定期维护) EMERGENCY(紧急抢修) INSPECTION(巡检) UPGRADE(升级改造) NEW_BUILD(新建建设) OTHER(其他)';
    const note2 = '# 优先级: LOW(低) NORMAL(普通) HIGH(高) URGENT(紧急)';
    const note3 = '# 负责人: 填写用户名(如tech01)，留空则不指派';
    return [header, ex1, ex2, ex3, note1, note2, note3].join(String.fromCharCode(10));
  }

  async importTickets(csvContent: string, creatorId: string) {
    const rows = this.parseCsvRows(csvContent);
    if (rows.length < 2) throw new Error('CSV 文件为空或只有表头');

    const header = rows[0].map(h => h.trim().toLowerCase());
    const codeIdx = header.findIndex(h => h.includes('设备编号') || h.includes('设备编码') || h === 'device_code' || h === 'device code');
    const titleIdx = header.findIndex(h => h.includes('标题') || h === 'title');
    const typeIdx = header.findIndex(h => h.includes('类型') || h === 'type');
    const priorityIdx = header.findIndex(h => h.includes('优先级') || h === 'priority');
    const descIdx = header.findIndex(h => h.includes('描述') || h === 'description');
    const assigneeIdx = header.findIndex(h => h.includes('负责人') || h === 'assignee');

    if (titleIdx === -1) throw new Error('CSV 必须包含: 工单标题');

    // 预加载设备和用户
    const devices = await this.prisma.device.findMany({ select: { id: true, code: true, name: true } });
    const deviceMap: Record<string, { id: string; name: string }> = {};
    devices.forEach(d => { deviceMap[d.code] = { id: d.id, name: d.name }; });

    const users = await this.prisma.user.findMany({ where: { isActive: true }, select: { id: true, username: true } });
    const userMap: Record<string, string> = {};
    users.forEach(u => { userMap[u.username] = u.id; });

    let success = 0, failed = 0;
    const errors: string[] = [];

    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      const title = (cols[titleIdx] || '').trim();
      if (!title) { failed++; errors.push('第' + (i + 1) + '行: 标题为空'); continue; }

      const deviceCode = codeIdx >= 0 ? (cols[codeIdx] || '').trim() : '';
      const type = typeIdx >= 0 ? (cols[typeIdx] || '').trim() : 'FAULT_REPAIR';
      const priority = priorityIdx >= 0 ? (cols[priorityIdx] || '').trim() : 'NORMAL';
      const description = descIdx >= 0 ? (cols[descIdx] || '').trim() : '';
      const assigneeName = assigneeIdx >= 0 ? (cols[assigneeIdx] || '').trim() : '';

      let deviceId: string | undefined;
      let deviceName = '';
      if (deviceCode && deviceMap[deviceCode]) {
        deviceId = deviceMap[deviceCode].id;
        deviceName = deviceMap[deviceCode].name;
      }

      let assigneeId: string | undefined;
      if (assigneeName && userMap[assigneeName]) {
        assigneeId = userMap[assigneeName];
      }

      try {
        await this.prisma.ticket.create({
          data: {
            ticketNo: this.genTicketNo(),
            title: deviceName ? title + ' - ' + deviceName : title,
            description: description || title,
            type: type as any,
            priority: priority as any,
            status: assigneeId ? 'ASSIGNED' : 'PENDING',
            deviceId,
            creatorId,
            assigneeId,
          },
        });
        if (deviceId) await this.syncDeviceStatus(deviceId);
        success++;
      } catch (e) {
        failed++;
        errors.push('第' + (i + 1) + '行: ' + e.message);
      }
    }

    this.logger.log('工单批量导入: 成功 ' + success + ', 失败 ' + failed);
    return { success, failed, errors: errors.slice(0, 20) };
  }


  // ========== 自适应导入（支持 CSV/XLS/XLSX）==========

  private readonly ADAPTIVE_FIELD_MAPPINGS: { field: string; patterns: string[] }[] = [
    { field: 'deviceCode', patterns: ['设备编号', '设备编码', '设备id', '设备号', '编号', 'device_code', 'device code', 'deviceid', 'code'] },
    { field: 'title', patterns: ['标题', '工单标题', '名称', '工单名称', 'title', 'name'] },
    { field: 'type', patterns: ['类型', '工单类型', 'type', 'ticket_type'] },
    { field: 'priority', patterns: ['优先级', 'priority', '紧急程度'] },
    { field: 'description', patterns: ['描述', '问题描述', '备注', '说明', 'description', 'remark', 'note'] },
    { field: 'assignee', patterns: ['负责人', '处理人', '技术员', '指派人', 'assignee', 'handler'] },
    { field: 'deviceName', patterns: ['设备名称', '设备名', 'device_name', 'device name', '点位名称'] },
    { field: 'location', patterns: ['位置', '地址', '安装位置', 'location', 'address'] },
    { field: 'deadline', patterns: ['截止时间', 'deadline', '期限'] },
  ];

  private readonly TYPE_MAP_REVERSE: Record<string, string> = {
    FAULT_REPAIR: '故障维修', REGULAR_MAINT: '定期维护', EMERGENCY: '紧急抢修',
    INSPECTION: '巡检', UPGRADE: '升级改造', NEW_BUILD: '新建建设', OTHER: '其他',
  };

  private readonly TYPE_MAP: Record<string, string> = {
    '故障维修': 'FAULT_REPAIR', '故障': 'FAULT_REPAIR', '维修': 'FAULT_REPAIR',
    '定期维护': 'REGULAR_MAINT', '维护': 'REGULAR_MAINT', '巡检': 'INSPECTION',
    '紧急抢修': 'EMERGENCY', '紧急': 'EMERGENCY',
    '升级改造': 'UPGRADE', '升级': 'UPGRADE',
    '新建建设': 'NEW_BUILD', '新建': 'NEW_BUILD', '建设': 'NEW_BUILD',
    '其他': 'OTHER',
  };

  private readonly PRIORITY_MAP: Record<string, string> = {
    '低': 'LOW', '普通': 'NORMAL', '正常': 'NORMAL', '中': 'NORMAL', '高': 'HIGH', '紧急': 'URGENT',
  };

  async adaptiveImport(fileBuffer: Buffer, originalName: string, creatorId: string) {
    // 1. 解析文件
    let allRows: string[][] = [];
    const ext = originalName.toLowerCase();

    // 图片文件走 OCR 流程
    if (ext.endsWith('.png') || ext.endsWith('.jpg') || ext.endsWith('.jpeg') || ext.endsWith('.bmp') || ext.endsWith('.gif')) {
      return this.imageImport(fileBuffer);
    }

    if (ext.endsWith('.xlsx') || ext.endsWith('.xls')) {
      const XLSX = require('xlsx');
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      allRows = data.map((row: any[]) => row.map((cell: any) => String(cell).trim()));
    } else {
      // CSV
      let csvContent: string;
      const buf = fileBuffer;
      if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) {
        csvContent = buf.toString('utf-8').slice(1);
      } else {
        const utf8 = buf.toString('utf-8');
        csvContent = utf8.includes('\uFFFD') ? require('iconv-lite').decode(buf, 'gbk') : utf8;
      }
      allRows = this.parseCsvRows(csvContent);
    }

    // 过滤空行
    allRows = allRows.filter(row => row.some(cell => cell.trim()));
    if (allRows.length < 2) throw new Error('文件为空或只有表头');

    const headers = allRows[0].map(h => h.trim());
    const dataRows = allRows.slice(1);

    // 2. 自动映射列
    const mapping: Record<string, number> = {};
    for (const fm of this.ADAPTIVE_FIELD_MAPPINGS) {
      for (let i = 0; i < headers.length; i++) {
        const h = headers[i].toLowerCase();
        if (fm.patterns.some(p => h.includes(p.toLowerCase()))) {
          if (mapping[fm.field] === undefined) { mapping[fm.field] = i; break; }
        }
      }
    }

    // 标题是必填 — 智能推断
    if (mapping['title'] === undefined) {
      // 没有明确的标题列，尝试从其他列推断
      // 优先级：设备名称 > 设备编号 > 描述 > 位置 > 第一列
      const fallbacks = ['deviceName', 'deviceCode', 'description', 'location'];
      for (const fb of fallbacks) {
        if (mapping[fb] !== undefined) { mapping['title'] = mapping[fb]; break; }
      }
      // 最后兜底：用第一列
      if (mapping['title'] === undefined && headers.length > 0) {
        mapping['title'] = 0;
      }
    }
    if (mapping['title'] === undefined) {
      throw new Error('文件至少需要一列数据');
    }

    // 3. 预加载设备和用户
    const devices = await this.prisma.device.findMany({ select: { id: true, code: true, name: true } });
    const deviceMap: Record<string, { id: string; name: string }> = {};
    devices.forEach(d => {
      deviceMap[d.code] = { id: d.id, name: d.name };
      deviceMap[d.name] = { id: d.id, name: d.name };
    });

    const users = await this.prisma.user.findMany({ where: { isActive: true }, select: { id: true, username: true } });
    const userMap: Record<string, string> = {};
    users.forEach(u => { userMap[u.username] = u.id; });

    // 4. 逐行导入
    let success = 0, failed = 0;
    const errors: string[] = [];
    const preview: any[] = [];

    for (let i = 0; i < dataRows.length; i++) {
      const cols = dataRows[i];
      const getVal = (field: string) => {
        const idx = mapping[field];
        return idx !== undefined && idx < cols.length ? cols[idx].trim() : '';
      };

      const title = getVal('title');
      if (!title) { failed++; errors.push('第' + (i + 2) + '行: 标题为空'); continue; }

      const deviceCode = getVal('deviceCode');
      const deviceNameVal = getVal('deviceName');
      const rawType = getVal('type');
      const rawPriority = getVal('priority');
      const description = getVal('description');
      const assigneeName = getVal('assignee');

      // 匹配设备
      let deviceId: string | undefined;
      let resolvedDeviceName = '';
      if (deviceCode && deviceMap[deviceCode]) {
        deviceId = deviceMap[deviceCode].id;
        resolvedDeviceName = deviceMap[deviceCode].name;
      } else if (deviceNameVal && deviceMap[deviceNameVal]) {
        deviceId = deviceMap[deviceNameVal].id;
        resolvedDeviceName = deviceMap[deviceNameVal].name;
      }

      // 解析类型
      let type = 'FAULT_REPAIR';
      if (rawType) {
        const upper = rawType.toUpperCase().replace(/[-\s]/g, '_');
        if (['FAULT_REPAIR', 'REGULAR_MAINT', 'EMERGENCY', 'INSPECTION', 'UPGRADE', 'NEW_BUILD', 'OTHER'].includes(upper)) {
          type = upper;
        } else {
          type = this.TYPE_MAP[rawType] || 'FAULT_REPAIR';
        }
      }

      // 解析优先级
      let priority = 'NORMAL';
      if (rawPriority) {
        const upper = rawPriority.toUpperCase();
        if (['LOW', 'NORMAL', 'HIGH', 'URGENT'].includes(upper)) {
          priority = upper;
        } else {
          priority = this.PRIORITY_MAP[rawPriority] || 'NORMAL';
        }
      }

      // 匹配负责人
      let assigneeId: string | undefined;
      if (assigneeName && userMap[assigneeName]) {
        assigneeId = userMap[assigneeName];
      }

      // 智能组合标题
      let finalTitle = title;
      if (resolvedDeviceName && title !== resolvedDeviceName) {
        // 标题和设备名不同，组合
        finalTitle = title + ' - ' + resolvedDeviceName;
      } else if (resolvedDeviceName && title === resolvedDeviceName) {
        // 标题就是设备名，加类型前缀
        const typeLabel = this.TYPE_MAP_REVERSE[type] || '维修';
        finalTitle = resolvedDeviceName + ' ' + typeLabel;
      }
      if (!finalTitle.trim()) finalTitle = description || '未命名工单';

      // 检查昨日重复工单
      let finalDesc = description || finalTitle;
      if (deviceId) {
        try {
          const yesterdayTickets = await this.findYesterdayTickets(deviceId);
          if (yesterdayTickets.length > 0) {
            const refs = yesterdayTickets.map(t => t.ticketNo + ' ' + t.title).join('；');
            finalDesc = finalDesc + '\n\n【昨日回单参考】' + refs;
          }
        } catch (e) {}
      }

      try {
        await this.prisma.ticket.create({
          data: {
            ticketNo: this.genTicketNo(),
            title: finalTitle,
            description: finalDesc,
            type: type as any,
            priority: priority as any,
            status: assigneeId ? 'ASSIGNED' : 'PENDING',
            deviceId,
            creatorId,
            assigneeId,
          },
        });
        success++;
        if (preview.length < 3) {
          preview.push({ title: resolvedDeviceName ? title + ' - ' + resolvedDeviceName : title, type, priority, device: resolvedDeviceName || deviceCode || '-', assignee: assigneeName || '-' });
        }
      } catch (e: any) {
        failed++;
        errors.push('第' + (i + 2) + '行: ' + e.message);
      }
    }

    this.logger.log(`自适应工单导入(${ext}): 成功 ${success}, 失败 ${failed}`);
    return {
      success,
      failed,
      totalRows: dataRows.length,
      headers,
      mapping: Object.fromEntries(Object.entries(mapping).map(([k, v]) => [k, headers[v as number]])),
      preview,
      errors: errors.slice(0, 20),
    };
  }



  // ========== 删除工单（仅 admin/zhangjun）==========
  async delete(id: string, userId: string, username: string) {
    if (!['admin', 'zhangjun'].includes(username)) {
      throw new Error('权限不足，仅 admin 和 zhangjun 可删除工单');
    }
    const ticket = await this.prisma.ticket.findUnique({ where: { id }, select: { id: true, deviceId: true, status: true } });
    if (!ticket) throw new Error('工单不存在');

    // Delete attachments files
    const attachments = await this.prisma.ticketAttachment.findMany({ where: { ticketId: id } });
    const fs = require('fs');
    const path = require('path');
    for (const a of attachments) {
      const filePath = path.join(__dirname, '..', '..', 'uploads', a.fileName);
      try { fs.unlinkSync(filePath); } catch(e) {}
      const wmPath = filePath.replace(/\.([^.]+)$/, '_wm.$1');
      try { fs.unlinkSync(wmPath); } catch(e) {}
    }

    // Delete ticket (cascades: attachments, comments, operation_logs)
    await this.prisma.ticket.delete({ where: { id } });

    // Sync device status
    if (ticket.deviceId) await this.syncDeviceStatus(ticket.deviceId);

    return { deleted: true };
  }

  // ========== 智能派单 ==========
  // ========== 请求协助 ==========
  async requestHelp(ticketId: string, userId: string, reason: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('工单不存在');
    if (ticket.status !== 'ASSIGNED' && ticket.status !== 'IN_PROGRESS') {
      throw new Error('只有已指派或处理中的工单才能请求协助');
    }
    await this.prisma.ticket.update({
      where: { id: ticketId },
      data: { helpNeeded: true, helpReason: reason || null },
    });
    // 记录操作日志
    await this.prisma.operationLog.create({
      data: { ticketId, userId, action: 'request_help', remark: reason || '请求协助' },
    });
    return { success: true };
  }

  async cancelHelp(ticketId: string) {
    await this.prisma.ticket.update({
      where: { id: ticketId },
      data: { helpNeeded: false, helpReason: null },
    });
    return { success: true };
  }

  async addHelper(ticketId: string, helperId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('工单不存在');
    const existing = ticket.helperIds ? ticket.helperIds.split(',').filter(Boolean) : [];
    if (!existing.includes(helperId)) {
      existing.push(helperId);
      await this.prisma.ticket.update({
        where: { id: ticketId },
        data: { helperIds: existing.join(','), helpNeeded: false },
      });
    }
    return { success: true };
  }

  async removeHelper(ticketId: string, helperId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('工单不存在');
    const existing = ticket.helperIds ? ticket.helperIds.split(',').filter(Boolean) : [];
    const filtered = existing.filter(id => id !== helperId);
    await this.prisma.ticket.update({
      where: { id: ticketId },
      data: { helperIds: filtered.length > 0 ? filtered.join(',') : null },
    });
    return { success: true };
  }

  async listHelpNeeded() {
    return this.prisma.ticket.findMany({
      where: { helpNeeded: true, status: { in: ['ASSIGNED', 'IN_PROGRESS'] } },
      include: {
        device: { select: { id: true, name: true, code: true, location: true } },
        assignee: { select: { id: true, realName: true } },
        creator: { select: { id: true, realName: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async smartDispatch(assigneeIds: string[]) {
    // 1. 获取所有待分配工单（含设备坐标）
    const pendingTickets = await this.prisma.ticket.findMany({
      where: { status: 'PENDING', assigneeId: null },
      include: {
        device: { select: { id: true, name: true, code: true, location: true, longitude: true, latitude: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    if (pendingTickets.length === 0) throw new Error('没有待分配的工单');
    if (!assigneeIds || assigneeIds.length === 0) throw new Error('请选择至少一个技术员');

    // 2. 获取每个技术员当前工作量 + 已有工单的地理位置
    const workloads = await Promise.all(
      assigneeIds.map(async (id) => {
        const active = await this.prisma.ticket.count({
          where: { assigneeId: id, status: { in: ['ASSIGNED', 'IN_PROGRESS'] } },
        });
        // 获取该技术员已有的活跃工单的设备坐标（用于地理聚类）
        const activeTickets = await this.prisma.ticket.findMany({
          where: { assigneeId: id, status: { in: ['ASSIGNED', 'IN_PROGRESS'] } },
          include: { device: { select: { longitude: true, latitude: true } } },
        });
        const coords = activeTickets
          .filter(t => t.device?.latitude && t.device?.longitude)
          .map(t => ({ lat: t.device.latitude, lng: t.device.longitude }));
        const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true, realName: true } });
        return { id, realName: user?.realName || '未知', activeTickets: active, existingCoords: coords };
      }),
    );

    // 3. 分离紧急工单和普通工单
    const urgentTickets = pendingTickets.filter(t => t.priority === 'URGENT');
    const normalTickets = pendingTickets.filter(t => t.priority !== 'URGENT');

    // 4. Haversine 距离计算（米）
    function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
      const R = 6371000;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLng = (lng2 - lng1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    // 5. 贪心地理聚类：将地理位置相近的工单聚成一组
    interface Cluster {
      tickets: typeof pendingTickets;
      centerLat: number;
      centerLng: number;
    }

    function buildClusters(tickets: typeof pendingTickets): Cluster[] {
      const withCoords = tickets.filter(t => t.device?.latitude && t.device?.longitude);
      const noCoords = tickets.filter(t => !t.device?.latitude || !t.device?.longitude);
      
      const clusters: Cluster[] = [];
      const CLUSTER_RADIUS = 1500; // 1.5公里内算同一簇

      // 贪心聚类
      for (const ticket of withCoords) {
        const lat = ticket.device!.latitude;
        const lng = ticket.device!.longitude;
        
        let bestCluster: Cluster | null = null;
        let bestDist = Infinity;
        
        for (const c of clusters) {
          const dist = haversine(lat, lng, c.centerLat, c.centerLng);
          if (dist < bestDist && dist < CLUSTER_RADIUS) {
            bestDist = dist;
            bestCluster = c;
          }
        }
        
        if (bestCluster) {
          bestCluster.tickets.push(ticket);
          // 更新簇中心
          const n = bestCluster.tickets.length;
          bestCluster.centerLat = bestCluster.centerLat * (n - 1) / n + lat / n;
          bestCluster.centerLng = bestCluster.centerLng * (n - 1) / n + lng / n;
        } else {
          clusters.push({ tickets: [ticket], centerLat: lat, centerLng: lng });
        }
      }

      // 无坐标的工单独成一簇
      if (noCoords.length > 0) {
        clusters.push({ tickets: noCoords, centerLat: 0, centerLng: 0 });
      }

      // 按工单数降序（大簇优先分配）
      clusters.sort((a, b) => b.tickets.length - a.tickets.length);
      return clusters;
    }

    // 6. 簇分配到技术员：考虑地理距离 + 工作量
    function assignClusters(clusters: Cluster[], techs: typeof workloads) {
      const assignments: { ticketId: string; assigneeId: string; assigneeName: string; ticketNo: string }[] = [];
      const techLoads = new Map(techs.map(t => [t.id, { ...t, assignedCount: 0 }]));

      for (const cluster of clusters) {
        // 找到最优技术员：优先选已有工单距离该簇最近的，同距离时选工作量最小的
        let bestTech: typeof techLoads extends Map<string, infer V> ? V : never | null = null;
        let bestScore = Infinity;

        for (const tech of techLoads.values()) {
          let minDist = Infinity;
          
          // 如果技术员有已有工单坐标，计算到该簇的最近距离
          if (tech.existingCoords.length > 0 && cluster.centerLat !== 0) {
            for (const coord of tech.existingCoords) {
              const d = haversine(cluster.centerLat, cluster.centerLng, coord.lat, coord.lng);
              minDist = Math.min(minDist, d);
            }
          } else {
            minDist = 0; // 无坐标信息时距离为0，仅按工作量分配
          }

          // 综合评分：距离权重 + 工作量权重
          // 距离越近分数越低，工作量越小分数越低
          // 距离越近分数越低（指数衰减，近距离优势更大）
          const distScore = minDist > 0 ? 1 - Math.exp(-minDist / 1500) : 0; // 1.5km 内衰减明显
          const loadScore = (tech.activeTickets + tech.assignedCount) / 15;
          const score = distScore * 0.7 + loadScore * 0.3; // 距离优先，工作量次之

          if (score < bestScore) {
            bestScore = score;
            bestTech = tech;
          }
        }

        if (!bestTech) continue;

        // 分配该簇所有工单
        for (const ticket of cluster.tickets) {
          assignments.push({
            ticketId: ticket.id,
            assigneeId: bestTech.id,
            assigneeName: bestTech.realName,
            ticketNo: ticket.ticketNo,
          });
          bestTech.assignedCount++;
          // 更新该技术员的坐标集（让后续簇能基于新分配的工单计算距离）
          if (ticket.device?.latitude && ticket.device?.longitude) {
            bestTech.existingCoords.push({ lat: ticket.device.latitude, lng: ticket.device.longitude });
          }
        }
      }

      return assignments;
    }

    // 7. 执行分配
    const urgentClusters = buildClusters(urgentTickets);
    const normalClusters = buildClusters(normalTickets);
    const allClusters = [...urgentClusters, ...normalClusters];

    const assignments = assignClusters(allClusters, workloads);

    // 8. 写入数据库
    const results = [];
    for (const a of assignments) {
      try {
        await this.prisma.ticket.update({
          where: { id: a.ticketId },
          data: { assigneeId: a.assigneeId, status: 'ASSIGNED' },
        });
        const ticket = await this.prisma.ticket.findUnique({ where: { id: a.ticketId }, select: { deviceId: true } });
        if (ticket?.deviceId) await this.syncDeviceStatus(ticket.deviceId);
        results.push({ ...a, status: 'success' });
      } catch (e) {
        results.push({ ...a, status: 'failed', error: (e as Error).message });
      }
    }

    // 9. 汇总
    const summary: Record<string, { name: string; count: number }> = {};
    results.forEach(r => {
      if (r.status === 'success') {
        if (!summary[r.assigneeId]) summary[r.assigneeId] = { name: r.assigneeName, count: 0 };
        summary[r.assigneeId].count++;
      }
    });

    return {
      total: pendingTickets.length,
      assigned: results.filter(r => r.status === 'success').length,
      failed: results.filter(r => r.status === 'failed').length,
      byAssignee: summary,
      details: results,
    };
  }

  async imageImport(imageBuffer: Buffer) {
    const fs = require('fs');
    const path = require('path');
    const { execSync } = require('child_process');
    const os = require('os');

    // Save buffer to temp file
    const tmpFile = path.join(os.tmpdir(), `ocr_${Date.now()}.png`);
    fs.writeFileSync(tmpFile, imageBuffer);

    try {
      // Run OCR parser script
      const scriptPath = path.join('/opt/tianwang-ticket', 'scripts', 'ocr_parser.py');
      const result = execSync(`python3 "${scriptPath}" "${tmpFile}"`, {
        timeout: 60000,
        encoding: 'utf-8',
        maxBuffer: 1024 * 1024,
      });

      const parsed = JSON.parse(result);
      return parsed;
    } catch (e: any) {
      this.logger.error('Image OCR failed: ' + e.message);
      throw new Error('图片识别失败: ' + e.message);
    } finally {
      // Clean up temp file
      try { fs.unlinkSync(tmpFile); } catch {}
    }
  }


  async ocrBatchCreate(devices: any[], userId: string) {
    // Preload all devices for matching
    const allDevices = await this.prisma.device.findMany({
      select: { id: true, code: true, name: true, status: true },
    });

    const results: any[] = [];
    let success = 0, matched = 0, failed = 0;

    for (const dev of devices) {
      try {
        // Match device by number (OCR extracts numbers like 228100, 229048)
        const deviceNo = dev.deviceNo || '';
        let dbDevice = null;

        if (deviceNo) {
          // Try exact code match first
          dbDevice = allDevices.find(d => d.code === deviceNo);
          if (!dbDevice) {
            // Try code ending with device number
            dbDevice = allDevices.find(d => d.code.endsWith(deviceNo));
          }
          if (!dbDevice) {
            // Try name containing device number
            dbDevice = allDevices.find(d => d.name.includes(deviceNo));
          }
        }

        // Also try matching by full name from OCR
        if (!dbDevice && dev.name) {
          dbDevice = allDevices.find(d => d.code === dev.name || d.name === dev.name);
        }

        const deviceId = dbDevice?.id || undefined;
        if (deviceId) matched++;

        const ticket = await this.prisma.ticket.create({
          data: {
            ticketNo: this.genTicketNo(),
            title: (dbDevice?.name || dev.name) + ' - 故障维修',
            description: [
              dbDevice ? '设备: ' + dbDevice.name + ' (' + dbDevice.code + ')' : '设备编号: ' + deviceNo,
              dev.duration ? '在线时长: ' + dev.duration : '',
              dev.remark || '从监控截图识别导入，设备异常需处理',
            ].filter(Boolean).join('\n'),
            type: 'FAULT_REPAIR',
            priority: dev.isFault ? 'URGENT' : 'HIGH',
            status: 'PENDING',
            deviceId,
            creatorId: userId,
          },
        });

        // Sync device status (will set to FAULT since there's now an open ticket)
        if (deviceId) await this.syncDeviceStatus(deviceId);

        await this.prisma.operationLog.create({
          data: { ticketId: ticket.id, userId, action: 'create', newValue: JSON.stringify({ status: 'PENDING', priority: ticket.priority, type: 'FAULT_REPAIR', source: 'image-ocr' }) },
        });

        results.push({ deviceNo, deviceName: dbDevice?.name || dev.name, deviceId, ticketId: ticket.id, ticketNo: ticket.ticketNo, status: 'success' });
        success++;
      } catch (e: any) {
        results.push({ deviceNo: dev.deviceNo, deviceName: dev.name, status: 'failed', error: e.message });
        failed++;
      }
    }

    return { total: devices.length, success, failed, matched, results };
  }


  // ========== 导出建设工单步骤数据 ==========
  async exportNewBuildXlsx(): Promise<Buffer> {
    const ExcelJS = require('exceljs');
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('建设工单数据');

    const tickets = await this.prisma.ticket.findMany({
      where: { type: 'NEW_BUILD' },
      include: {
        assignee: { select: { realName: true } },
        device: { select: { code: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    sheet.columns = [
      { header: '工单编号', key: 'ticketNo', width: 20 },
      { header: '标题', key: 'title', width: 30 },
      { header: '状态', key: 'status', width: 12 },
      { header: '当前步骤', key: 'currentStep', width: 10 },
      { header: '指派人', key: 'assignee', width: 10 },
      { header: '设备编号', key: 'deviceCode', width: 15 },
      { header: '设备名称', key: 'deviceName', width: 20 },
      { header: '步骤1-状态', key: 'step1Status', width: 12 },
      { header: '步骤1-备注', key: 'step1Remark', width: 20 },
      { header: '步骤1-支臂长度1', key: 'step1BracketLength1', width: 14 },
      { header: '步骤1-支臂长度2', key: 'step1BracketLength2', width: 14 },
      { header: '步骤1-支臂长度3', key: 'step1BracketLength3', width: 14 },
      { header: '步骤1-法兰类型', key: 'step1FlangeType', width: 14 },
      { header: '步骤1-箱子方向', key: 'step1BoxDirection', width: 14 },
      { header: '步骤1-时间', key: 'step1At', width: 18 },
      { header: '步骤1-照片', key: 'step1Photos', width: 30 },
      { header: '步骤2-状态', key: 'step2Status', width: 12 },
      { header: '步骤2-放线米数', key: 'step2CableMeters', width: 14 },
      { header: '步骤2-搭电方式', key: 'step2PowerType', width: 14 },
      { header: '步骤2-表号', key: 'step2MeterNo', width: 14 },
      { header: '步骤2-联系人', key: 'step2ContactName', width: 12 },
      { header: '步骤2-电话', key: 'step2ContactPhone', width: 14 },
      { header: '步骤2-备注', key: 'step2Remark', width: 20 },
      { header: '步骤2-时间', key: 'step2At', width: 18 },
      { header: '步骤2-照片', key: 'step2Photos', width: 30 },
      { header: '步骤3-状态', key: 'step3Status', width: 12 },
      { header: '步骤3-时间', key: 'step3At', width: 18 },
      { header: '步骤3-照片', key: 'step3Photos', width: 30 },
      { header: '步骤4-状态', key: 'step4Status', width: 12 },
      { header: '步骤4-IP地址', key: 'step4IpAddress', width: 16 },
      { header: '步骤4-时间', key: 'step4At', width: 18 },
      { header: '步骤4-照片', key: 'step4Photos', width: 30 },
      { header: '创建时间', key: 'createdAt', width: 18 },
      { header: '完成时间', key: 'completedAt', width: 18 },
    ];

    const statusTextMap: Record<string, string> = {
      PENDING: '待处理', ASSIGNED: '已指派', IN_PROGRESS: '处理中',
      PENDING_REVIEW: '待审核', COMPLETED: '已完成', CLOSED: '已关闭', REOPENED: '已重开',
    };

    for (const t of tickets) {
      sheet.addRow({
        ticketNo: t.ticketNo,
        title: t.title,
        status: statusTextMap[t.status] || t.status,
        currentStep: t.currentStep,
        assignee: t.assignee?.realName || '',
        deviceCode: t.device?.code || '',
        deviceName: t.device?.name || '',
        step1Status: t.step1Status || '',
        step1Remark: t.step1Remark || '',
        step1BracketLength1: t.step1BracketLength1 ?? '',
        step1BracketLength2: t.step1BracketLength2 ?? '',
        step1BracketLength3: t.step1BracketLength3 ?? '',
        step1FlangeType: t.step1FlangeType || '',
        step1BoxDirection: t.step1BoxDirection || '',
        step1At: t.step1At ? new Date(t.step1At).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '',
        step1Photos: t.step1Photos || '',
        step2Status: t.step2Status || '',
        step2CableMeters: t.step2CableMeters ?? '',
        step2PowerType: t.step2PowerType || '',
        step2MeterNo: t.step2MeterNo || '',
        step2ContactName: t.step2ContactName || '',
        step2ContactPhone: t.step2ContactPhone || '',
        step2Remark: t.step2Remark || '',
        step2At: t.step2At ? new Date(t.step2At).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '',
        step2Photos: t.step2Photos || '',
        step3Status: t.step3Status || '',
        step3At: t.step3At ? new Date(t.step3At).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '',
        step3Photos: t.step3Photos || '',
        step4Status: t.step4Status || '',
        step4IpAddress: t.step4IpAddress || '',
        step4At: t.step4At ? new Date(t.step4At).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '',
        step4Photos: t.step4Photos || '',
        createdAt: t.createdAt ? new Date(t.createdAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '',
        completedAt: t.completedAt ? new Date(t.completedAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '',
      });
    }

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    headerRow.height = 30;
    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    if (tickets.length > 0) {
      sheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: sheet.columns.length },
      };
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

}