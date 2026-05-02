import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, HttpException, HttpStatus, UseInterceptors, UploadedFile, Res } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { TicketsService } from './tickets.service';
import { PrismaService } from '../common/prisma.service';
import * as iconv from 'iconv-lite';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { Response } from 'express';

@ApiTags('工单')
@Controller('tickets')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TicketsController {
  constructor(private ticketsService: TicketsService, private prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: '工单列表' })
  async list(@Query() query: any, @Request() req: any) {
    const data = await this.ticketsService.list(query, req.user.userId, req.user.role);
    return { code: 0, data };
  }

  @Get('csv-template')
  @ApiOperation({ summary: '下载工单导入模板' })
  async csvTemplate() {
    const csv = this.ticketsService.generateTicketCsvTemplate();
    return { code: 0, data: { csv, filename: '工单导入模板.csv' } };
  }

  @Post('import')
  @ApiOperation({ summary: 'CSV 批量导入工单' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async importCsv(@UploadedFile() file: Express.Multer.File, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    if (!file) throw new HttpException('请选择 CSV 文件', HttpStatus.BAD_REQUEST);
    try {
      let csvContent: string;
      const buf = file.buffer;
      if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) {
        csvContent = buf.toString('utf-8').slice(1);
      } else {
        const utf8 = buf.toString('utf-8');
        if (utf8.includes('\uFFFD')) {
          csvContent = iconv.decode(buf, 'gbk');
        } else {
          csvContent = utf8;
        }
      }
      const data = await this.ticketsService.importTickets(csvContent, req.user.userId);
      return { code: 0, data, message: '导入完成: 成功' + data.success + '条, 失败' + data.failed + '条' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  
  @Post('adaptive-import')
  @ApiOperation({ summary: '智能导入工单（支持CSV/XLS/XLSX/图片OCR）' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async adaptiveImport(@UploadedFile() file: Express.Multer.File, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    if (!file) throw new HttpException('请选择文件（支持 CSV/XLS/XLSX）', HttpStatus.BAD_REQUEST);
    try {
      const data = await this.ticketsService.adaptiveImport(file.buffer, file.originalname, req.user.userId);
      return { code: 0, data, message: `导入完成: 成功${data.success}条, 失败${data.failed}条` };
    } catch (e: any) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }


  @Post('ocr-batch-create')
  @ApiOperation({ summary: 'OCR识别结果批量创建工单（自动匹配设备）' })
  async ocrBatchCreate(@Body() body: { devices: any[] }, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    if (!body.devices || !body.devices.length) throw new HttpException('请提供设备列表', HttpStatus.BAD_REQUEST);
    const data = await this.ticketsService.ocrBatchCreate(body.devices, req.user.userId);
    return { code: 0, data, message: `创建完成: 成功${data.success}个, 匹配设备${data.matched}个` };
  }

  @Post('image-import')
  @ApiOperation({ summary: '图片识别导入工单（OCR）' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async imageImport(@UploadedFile() file: Express.Multer.File, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    if (!file) throw new HttpException('请选择图片文件', HttpStatus.BAD_REQUEST);
    try {
      const data = await this.ticketsService.imageImport(file.buffer);
      return { code: 0, data };
    } catch (e: any) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

@Get('yesterday-tickets')
  @ApiOperation({ summary: '查找昨日同一设备的已关闭工单' })
  async yesterdayTickets(@Query('deviceId') deviceId: string) {
    if (!deviceId) throw new HttpException('请提供设备ID', HttpStatus.BAD_REQUEST);
    const data = await this.ticketsService.findYesterdayTickets(deviceId);
    return { code: 0, data };
  }

  @Get('help-needed/list')
  @ApiOperation({ summary: '需要协助的工单列表' })
  async listHelpNeeded() {
    const data = await this.ticketsService.listHelpNeeded();
    return { code: 0, data };
  }

  @Get('export-new-build')
  @ApiOperation({ summary: '导出建设工单步骤数据(XLSX)' })
  async exportNewBuild(@Res() res: Response) {
    try {
      const buffer = await this.ticketsService.exportNewBuildXlsx();
      const filename = '\u5efa\u8bbe\u5de5\u5355\u6570\u636e_' + new Date().toISOString().slice(0,10).replace(/-/g,'') + '.xlsx';
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', "attachment; filename*=UTF-8''" + encodeURIComponent(filename));
      res.send(buffer);
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Get(':id')
  @ApiOperation({ summary: '工单详情' })
  async detail(@Param('id') id: string) {
    const data = await this.ticketsService.detail(id);
    if (!data) throw new HttpException('工单不存在', HttpStatus.NOT_FOUND);
    return { code: 0, data };
  }

  @Post()
  @ApiOperation({ summary: '创建工单' })
  async create(@Body() body: any, @Request() req: any) {
    const data = await this.ticketsService.create(body, req.user.userId);
    return { code: 0, data, message: '创建成功' };
  }

  @Put(':id')
  @ApiOperation({ summary: '更新工单' })
  async update(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    const data = await this.ticketsService.update(id, body, req.user.userId);
    return { code: 0, data, message: '更新成功' };
  }

  @Post(':id/assign')
  @ApiOperation({ summary: '指派工单' })
  async assign(@Param('id') id: string, @Body() body: { assigneeId: string }, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    const data = await this.ticketsService.assign(id, body.assigneeId, req.user.userId);
    return { code: 0, data, message: '指派成功' };
  }

  @Post(':id/start')
  @ApiOperation({ summary: '开始处理' })
  async start(@Param('id') id: string, @Request() req: any) {
    try {
      const data = await this.ticketsService.start(id, req.user.userId);
      return { code: 0, data, message: '已开始处理' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Post(':id/complete')
  @ApiOperation({ summary: '提交完成' })
  async complete(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    try {
      const data = await this.ticketsService.complete(id, body, req.user.userId);
      return { code: 0, data, message: '已提交' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Post(':id/close')
  @ApiOperation({ summary: '关闭工单（管理员可关闭任意状态工单）' })
  async close(@Param('id') id: string, @Body() body: { remark?: string }, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    const data = await this.ticketsService.close(id, req.user.userId, body?.remark);
    return { code: 0, data, message: '已关闭' };
  }

  @Post(':id/confirm-link')
  @ApiOperation({ summary: '确认链路恢复（关闭LINK_PENDING工单）' })
  async confirmLink(@Param('id') id: string, @Request() req: any) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.userId } });
    if (!user?.canConfirmLink && req.user.role !== 'ADMIN') throw new HttpException('无链路确认权限', HttpStatus.FORBIDDEN);
    const data = await this.ticketsService.confirmLink(id, req.user.userId);
    return { code: 0, data, message: '链路已恢复' };
  }

  @Post(':id/reopen')
  @ApiOperation({ summary: '重开工单' })
  async reopen(@Param('id') id: string, @Body() body: { reason: string }, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    const data = await this.ticketsService.reopen(id, body.reason, req.user.userId);
    return { code: 0, data, message: '已重开' };
  }

  @Post(':id/comments')
  @ApiOperation({ summary: '添加评论' })
  async addComment(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    const data = await this.ticketsService.addComment(id, body, req.user.userId);
    return { code: 0, data };
  }

  @Get(':id/logs')
  @ApiOperation({ summary: '操作日志' })
  async getLogs(@Param('id') id: string) {
    const data = await this.ticketsService.getLogs(id);
    return { code: 0, data };
  }

  @Post('batch-claim')
  @ApiOperation({ summary: '批量接单' })
  async batchClaim(@Body() body: { ids: string[] }, @Request() req: any) {
    if (!body.ids?.length) throw new HttpException('请选择工单', HttpStatus.BAD_REQUEST);
    const data = await this.ticketsService.batchClaim(body.ids, req.user.userId);
    return { code: 0, data, message: `批量接单完成: 成功${data.success}条, 失败${data.failed}条` };
  }

  @Post('suggest')
  @ApiOperation({ summary: 'AI 智能建议（类型/优先级/设备/处理人）' })
  async suggest(@Body() body: { description: string }) {
    if (!body.description) throw new HttpException('请输入描述', HttpStatus.BAD_REQUEST);
    const data = await this.ticketsService.suggestTicket(body.description);
    return { code: 0, data };
  }

  @Post(':id/claim')
  @ApiOperation({ summary: '自主接单' })
  async claim(@Param('id') id: string, @Request() req: any) {
    try {
      const data = await this.ticketsService.claim(id, req.user.userId);
      return { code: 0, data, message: '已接单' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Post(':id/transfer')
  @ApiOperation({ summary: '转单' })
  async transfer(@Param('id') id: string, @Body() body: { assigneeId: string; reason?: string }, @Request() req: any) {
    try {
      const data = await this.ticketsService.transfer(id, body.assigneeId, body.reason || '', req.user.userId);
      return { code: 0, data, message: '转单成功' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Post(':id/step/:step')
  @ApiOperation({ summary: '完成建设工单步骤' })
  async completeStep(
    @Param('id') id: string,
    @Param('step') step: string,
    @Body() body: any,
    @Request() req: any,
  ) {
    try {
      console.log(`[controller-step] raw step=${step}, bodyKeys=${Object.keys(body).join(',')}, body=${JSON.stringify(body).substring(0,200)}`);
      const data = await this.ticketsService.completeStep(id, Number(step), body, req.user.userId);
      return { code: 0, data, message: `第${step}步完成` };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }


  @Post(':id/step/:step/reset')
  @ApiOperation({ summary: '重置建设工单步骤（删除该步及后续数据，回退到该步）' })
  async resetStep(
    @Param('id') id: string,
    @Param('step') step: string,
    @Request() req: any,
  ) {
    try {
      const data = await this.ticketsService.resetStep(id, Number(step), req.user.userId);
      return { code: 0, data, message: `第${step}步已重置` };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除工单（仅admin/zhangjun）' })
  async delete(@Param('id') id: string, @Request() req: any) {
    try {
      const data = await this.ticketsService.delete(id, req.user.userId, req.user.username || '');
      return { code: 0, data, message: '工单已删除' };
    } catch (e) {
      throw new HttpException(e.message, 400);
    }
  }

    @Post(':id/request-help')
  @ApiOperation({ summary: '请求协助' })
  async requestHelp(@Param('id') id: string, @Body() body: { reason?: string }, @Request() req: any) {
    return this.ticketsService.requestHelp(id, req.user.id, body.reason || '');
  }

  @Post(':id/cancel-help')
  @ApiOperation({ summary: '取消协助请求' })
  async cancelHelp(@Param('id') id: string) {
    return this.ticketsService.cancelHelp(id);
  }

  @Post(':id/add-helper')
  @ApiOperation({ summary: '添加协助人' })
  async addHelper(@Param('id') id: string, @Body() body: { helperId: string }) {
    return this.ticketsService.addHelper(id, body.helperId);
  }

  @Post(':id/remove-helper')
  @ApiOperation({ summary: '移除协助人' })
  async removeHelper(@Param('id') id: string, @Body() body: { helperId: string }) {
    return this.ticketsService.removeHelper(id, body.helperId);
  }

  @Post('smart-dispatch')
  @ApiOperation({ summary: '智能派单' })
  async smartDispatch(@Body() body: { assigneeIds: string[] }, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', 403);
    try {
      const data = await this.ticketsService.smartDispatch(body.assigneeIds);
      return { code: 0, data, message: '智能派单完成' };
    } catch (e) {
      throw new HttpException(e.message, 400);
    }
  }

}
