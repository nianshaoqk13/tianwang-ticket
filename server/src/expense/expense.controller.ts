import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards, Request, HttpException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ExpenseService } from './expense.service';
import { PrismaService } from '../common/prisma.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';

@ApiTags('报销管理')
@Controller('expenses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ExpenseController {
  constructor(private svc: ExpenseService, private prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: '报销单列表' })
  async list(@Query() query: any, @Request() req: any) {
    return { code: 0, data: await this.svc.list(query, req.user.userId, req.user.role) };
  }

  @Get('stats')
  @ApiOperation({ summary: '报销统计' })
  async stats(@Request() req: any) {
    return { code: 0, data: await this.svc.stats(req.user.userId, req.user.role) };
  }

  @Get('monthly-report')
  @ApiOperation({ summary: '月度报表' })
  async monthlyReport(@Query() query: any) {
    return { code: 0, data: await this.svc.monthlyReport(query) };
  }

  @Get('categories')
  @ApiOperation({ summary: '费用类型列表' })
  async categories() {
    return { code: 0, data: this.svc.categoryLabels() };
  }

  @Get(':id')
  @ApiOperation({ summary: '报销单详情' })
  async detail(@Param('id') id: string) {
    return { code: 0, data: await this.svc.detail(id) };
  }

  @Post()
  @ApiOperation({ summary: '创建报销单' })
  async create(@Body() body: any, @Request() req: any) {
    try { return { code: 0, data: await this.svc.create(body, req.user.userId) }; }
    catch (e) { throw new HttpException(e.message, 400); }
  }

  @Put(':id')
  @ApiOperation({ summary: '编辑报销单' })
  async update(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    try { return { code: 0, data: await this.svc.update(id, body, req.user.userId) }; }
    catch (e) { throw new HttpException(e.message, 400); }
  }

  @Post(':id/submit')
  @ApiOperation({ summary: '提交报销单' })
  async submit(@Param('id') id: string, @Request() req: any) {
    try { return { code: 0, data: await this.svc.submit(id, req.user.userId), message: '已提交' }; }
    catch (e) { throw new HttpException(e.message, 400); }
  }

  @Post(':id/approve')
  @ApiOperation({ summary: '审批报销单' })
  async approve(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    // 管理员或有审批权限的角色可审批
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.expenseApprove || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    try { return { code: 0, data: await this.svc.approve(id, req.user.userId, body.approved !== false, body.rejectReason), message: body.approved !== false ? '已批准' : '已拒绝' }; }
    catch (e) { throw new HttpException(e.message, 400); }
  }

  @Post(':id/pay')
  @ApiOperation({ summary: '标记已支付' })
  async pay(@Param('id') id: string, @Request() req: any) {
    // 管理员或有审批权限的角色可审批
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) { const pc = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } }); const perms = pc ? JSON.parse(pc.value) : {}; if (!(perms.expenseApprove || []).includes(req.user.role)) throw new HttpException('权限不足', 403); }
    try { return { code: 0, data: await this.svc.pay(id), message: '已标记支付' }; }
    catch (e) { throw new HttpException(e.message, 400); }
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: '取消报销单' })
  async cancel(@Param('id') id: string, @Request() req: any) {
    try { return { code: 0, data: await this.svc.cancel(id, req.user.userId), message: '已取消' }; }
    catch (e) { throw new HttpException(e.message, 400); }
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除报销单（仅admin/zhangjun）' })
  async delete(@Param('id') id: string, @Request() req: any) {
    try { return { code: 0, data: await this.svc.delete(id, req.user.userId, req.user.username || ''), message: '已删除' }; }
    catch (e) { throw new HttpException(e.message, 400); }
  }
}
