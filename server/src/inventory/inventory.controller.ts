import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';

@ApiTags('库存管理')
@Controller('inventory')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class InventoryController {
  constructor(private inventoryService: InventoryService) {}

  // ========== 物料管理 ==========
  @Get('items')
  @ApiOperation({ summary: '物料列表' })
  async listItems(@Query() query: any) {
    const data = await this.inventoryService.listItems(query);
    return { code: 0, data };
  }

  @Get('items/:id')
  @ApiOperation({ summary: '物料详情' })
  async getItem(@Param('id') id: string) {
    const data = await this.inventoryService.getItem(id);
    if (!data) throw new HttpException('物料不存在', HttpStatus.NOT_FOUND);
    return { code: 0, data };
  }

  @Post('items')
  @ApiOperation({ summary: '创建物料' })
  async createItem(@Body() body: any, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    const data = await this.inventoryService.createItem(body);
    return { code: 0, data, message: '创建成功' };
  }

  @Put('items/:id')
  @ApiOperation({ summary: '更新物料' })
  async updateItem(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    const data = await this.inventoryService.updateItem(id, body);
    return { code: 0, data, message: '更新成功' };
  }

  @Delete('items/:id')
  @ApiOperation({ summary: '删除物料' })
  async deleteItem(@Param('id') id: string, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    await this.inventoryService.deleteItem(id);
    return { code: 0, message: '已删除' };
  }

  // ========== 入库 ==========
  @Post('inbound')
  @ApiOperation({ summary: '入库' })
  async inbound(@Body() body: { itemId: string; quantity: number; remark?: string }, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    try {
      const data = await this.inventoryService.inbound(body.itemId, body.quantity, req.user.userId, body.remark);
      return { code: 0, data, message: '入库成功' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  // ========== 出库（领用）==========
  @Post('outbound')
  @ApiOperation({ summary: '出库领用' })
  async outbound(@Body() body: { itemId: string; quantity: number; technicianId: string; ticketId?: string; remark?: string }, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    try {
      const data = await this.inventoryService.outbound(body.itemId, body.quantity, req.user.userId, body.technicianId, body.ticketId, body.remark);
      return { code: 0, data, message: '出库成功' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  // ========== 退还入库 ==========
  @Post('return')
  @ApiOperation({ summary: '退还入库' })
  async returnItem(@Body() body: { itemId: string; quantity: number; technicianId: string; ticketId?: string; remark?: string }, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    try {
      const data = await this.inventoryService.returnItem(body.itemId, body.quantity, req.user.userId, body.technicianId, body.ticketId, body.remark);
      return { code: 0, data, message: '退还成功' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  // ========== 确认使用 ==========
  @Post('use')
  @ApiOperation({ summary: '确认使用' })
  async useItem(@Body() body: { itemId: string; quantity: number; ticketId?: string; remark?: string }, @Request() req: any) {
    try {
      const data = await this.inventoryService.useItem(body.itemId, body.quantity, req.user.userId, req.user.userId, body.ticketId, body.remark);
      return { code: 0, data, message: '已确认使用' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  // ========== 小程序：技术员领用 ==========
  @Post('technician/outbound')
  @ApiOperation({ summary: '技术员领用' })
  async technicianOutbound(@Body() body: any, @Request() req: any) {
    try {
      const data = await this.inventoryService.technicianOutbound(body, req.user.userId);
      return { code: 0, data, message: '领用成功' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  // ========== 小程序：技术员退还 ==========
  @Post('technician/return')
  @ApiOperation({ summary: '技术员退还' })
  async technicianReturn(@Body() body: any, @Request() req: any) {
    try {
      const data = await this.inventoryService.technicianReturn(body, req.user.userId);
      return { code: 0, data, message: '退还成功' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  // ========== 查询 ==========
  @Get('transactions')
  @ApiOperation({ summary: '库存操作记录' })
  async transactions(@Query() query: any) {
    const data = await this.inventoryService.transactions(query);
    return { code: 0, data };
  }

  @Get('alerts')
  @ApiOperation({ summary: '库存预警' })
  async alerts() {
    const data = await this.inventoryService.alerts();
    return { code: 0, data };
  }

  @Get('stats')
  @ApiOperation({ summary: '库存统计' })
  async stats() {
    const data = await this.inventoryService.stats();
    return { code: 0, data };
  }

  @Get('categories')
  @ApiOperation({ summary: '物料分类列表' })
  async categories() {
    const data = await this.inventoryService.categories();
    return { code: 0, data };
  }
}
