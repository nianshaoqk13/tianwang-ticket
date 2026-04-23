import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { PrismaService } from '../common/prisma.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';

@ApiTags('库存管理')
@Controller('inventory')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class InventoryController {
  constructor(private svc: InventoryService, private prisma: PrismaService) {}

  // ========== 物料管理 ==========
  @Get('items') async listItems(@Query() q: any) { return { code: 0, data: await this.svc.listItems(q) }; }
  @Get('items/:id') async getItem(@Param('id') id: string) { const d = await this.svc.getItem(id); if (!d) throw new HttpException('物料不存在', 404); return { code: 0, data: d }; }
  @Post('items') async createItem(@Body() b: any, @Request() req: any) {
    // 库管或管理员可审批
    if (!['ADMIN','MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.inventoryRequisition || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    try { return { code: 0, data: await this.svc.createItem(b), message: '创建成功' }; } catch(e) { throw new HttpException(e.message, 400); }
  }
  @Put('items/:id') async updateItem(@Param('id') id: string, @Body() b: any, @Request() req: any) {
    // 库管或管理员可审批
    if (!['ADMIN','MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.inventoryRequisition || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    return { code: 0, data: await this.svc.updateItem(id, b), message: '更新成功' };
  }
  @Delete('items/:id') async deleteItem(@Param('id') id: string, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new HttpException('权限不足', 403);
    return { code: 0, data: await this.svc.deleteItem(id), message: '已删除' };
  }

  // ========== 入库 ==========
  @Post('inbound') async inbound(@Body() b: any, @Request() req: any) {
    // 库管或管理员可审批
    if (!['ADMIN','MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.inventoryRequisition || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    try { return { code: 0, data: await this.svc.inbound(b.itemId, b.quantity, req.user.userId, b.remark, b.serialNo), message: '入库成功' }; } catch(e) { throw new HttpException(e.message, 400); }
  }

  // ========== 出库（库管直接操作）==========
  @Post('outbound') async outbound(@Body() b: any, @Request() req: any) {
    // 库管或管理员可审批
    if (!['ADMIN','MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.inventoryRequisition || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    try { return { code: 0, data: await this.svc.outbound(b.itemId, b.quantity, req.user.userId, b.technicianId, b.ticketId, b.remark, b.serialNo), message: '出库成功' }; } catch(e) { throw new HttpException(e.message, 400); }
  }

  // ========== 退还（库管直接操作）==========
  @Post('return') async returnItem(@Body() b: any, @Request() req: any) {
    // 库管或管理员可审批
    if (!['ADMIN','MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.inventoryRequisition || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    try { return { code: 0, data: await this.svc.returnItem(b.itemId, b.quantity, req.user.userId, b.technicianId, b.ticketId, b.remark, b.serialNo), message: '退还成功' }; } catch(e) { throw new HttpException(e.message, 400); }
  }

  // ========== 确认使用 ==========
  @Post('use') async useItem(@Body() b: any, @Request() req: any) {
    try { return { code: 0, data: await this.svc.useItem(b.itemId, b.quantity, req.user.userId, b.ticketId, b.remark), message: '已确认使用' }; } catch(e) { throw new HttpException(e.message, 400); }
  }

  // ========== 盘点调整 ==========
  @Post('adjust') async adjustStock(@Body() b: any, @Request() req: any) {
    // 库管或管理员可审批
    if (!['ADMIN','MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.inventoryRequisition || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    try { return { code: 0, data: await this.svc.adjustStock(b.itemId, b.newQty, req.user.userId, b.remark), message: '调整成功' }; } catch(e) { throw new HttpException(e.message, 400); }
  }

  // ========== 调拨 ==========
  @Post('transfer') async createTransfer(@Body() b: any, @Request() req: any) {
    // 库管或管理员可审批
    if (!['ADMIN','MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.inventoryRequisition || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    try { return { code: 0, data: await this.svc.createTransfer(b, req.user.userId), message: '调拨申请已提交' }; } catch(e) { throw new HttpException(e.message, 400); }
  }
  @Post('transfer/:id/approve') async approveTransfer(@Param('id') id: string, @Body() b: any, @Request() req: any) {
    // 库管或管理员可审批
    if (!['ADMIN','MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.inventoryRequisition || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    try { return { code: 0, data: await this.svc.approveTransfer(id, req.user.userId, b.approved !== false, b.remark), message: b.approved !== false ? '已批准' : '已拒绝' }; } catch(e) { throw new HttpException(e.message, 400); }
  }
  @Post('transfer/:id/complete') async completeTransfer(@Param('id') id: string, @Request() req: any) {
    // 库管或管理员可审批
    if (!['ADMIN','MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.inventoryRequisition || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    try { return { code: 0, data: await this.svc.completeTransfer(id, req.user.userId), message: '调拨完成' }; } catch(e) { throw new HttpException(e.message, 400); }
  }
  @Post('transfer/:id/cancel') async cancelTransfer(@Param('id') id: string, @Request() req: any) {
    try { return { code: 0, data: await this.svc.cancelTransfer(id, req.user.userId), message: '已取消' }; } catch(e) { throw new HttpException(e.message, 400); }
  }
  @Get('transfers') async listTransfers(@Query() q: any) { return { code: 0, data: await this.svc.listTransfers(q) }; }

  // ========== 师傅个人库存 ==========
  @Get('my-stock') async myStock(@Request() req: any) {
    return { code: 0, data: await this.svc.getMyStock(req.user.userId) };
  }

  // ========== 领用申请（师傅发起）==========
  @Post('requisition') async createRequisition(@Body() b: any, @Request() req: any) {
    try { return { code: 0, data: await this.svc.createRequisition(b, req.user.userId), message: '领用申请已提交' }; } catch(e) { throw new HttpException(e.message, 400); }
  }

  // ========== 退还申请（师傅发起）==========
  @Post('return-request') async createReturnRequest(@Body() b: any, @Request() req: any) {
    try { return { code: 0, data: await this.svc.createReturnRequest(b, req.user.userId), message: '退还申请已提交' }; } catch(e) { throw new HttpException(e.message, 400); }
  }

  // ========== 审批申请（库管）==========
  @Post('requisition/:id/approve') async approveRequisition(@Param('id') id: string, @Body() b: any, @Request() req: any) {
    // 库管或管理员可审批
    if (!['ADMIN','MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.inventoryRequisition || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    try { return { code: 0, data: await this.svc.approveRequisition(id, req.user.userId, b.approved !== false, b.items, b.rejectReason), message: b.approved !== false ? '已批准' : '已拒绝' }; } catch(e) { throw new HttpException(e.message, 400); }
  }

  // ========== 从个人库存使用备件（工单场景）==========
  @Post('use-from-stock') async useFromStock(@Body() b: any, @Request() req: any) {
    try { return { code: 0, data: await this.svc.useFromStock(b, req.user.userId), message: '已使用' }; } catch(e) { throw new HttpException(e.message, 400); }
  }

  // ========== 查询申请单 ==========
  @Get('requisitions') async listRequisitions(@Query() q: any) {
    return { code: 0, data: await this.svc.listRequisitions(q) };
  }

  // ========== 查询 ==========
  @Get('transactions') async transactions(@Query() q: any) { return { code: 0, data: await this.svc.transactions(q) }; }
  @Get('alerts') async alerts() { return { code: 0, data: await this.svc.alerts() }; }
  @Get('stats') async stats() { return { code: 0, data: await this.svc.stats() }; }
  @Get('categories') async categories() { return { code: 0, data: await this.svc.categories() }; }
}
