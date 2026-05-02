import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, HttpException, HttpStatus, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { DevicesService } from './devices.service';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import * as iconv from 'iconv-lite';

@ApiTags('设备')
@Controller('devices')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DevicesController {
  constructor(private devicesService: DevicesService) {}

  @Get()
  @ApiOperation({ summary: '设备列表' })
  async list(@Query() query: any) {
    const data = await this.devicesService.list(query);
    return { code: 0, data };
  }

  @Get('stats')
  @ApiOperation({ summary: '设备统计' })
  async stats() {
    const data = await this.devicesService.stats();
    return { code: 0, data };
  }

  @Get('map')
  @ApiOperation({ summary: '地图设备数据' })
  async mapDevices(@Query('keyword') keyword?: string, @Query('status') status?: string, @Query('categoryId') categoryId?: string, @Query('lightweight') lightweight?: string) {
    const data = await this.devicesService.mapDevices(keyword, status, categoryId, lightweight);
    return { code: 0, data };
  }

  @Get('markers')
  @ApiOperation({ summary: '地图标记点（服务端聚合+裁剪）' })
  async getMarkers(
    @Query('swLat') swLat: string, @Query('swLng') swLng: string,
    @Query('neLat') neLat: string, @Query('neLng') neLng: string,
    @Query('zoom') zoom: string,
    @Query('status') status?: string, @Query('categoryId') categoryId?: string,
    @Query('step') step?: string,
    @Query('bracketEmpty') bracketEmpty?: string,
  ) {
    const data = await this.devicesService.getServerMarkers({
      swLat: parseFloat(swLat), swLng: parseFloat(swLng),
      neLat: parseFloat(neLat), neLng: parseFloat(neLng),
      zoom: parseInt(zoom) || 13,
      status, categoryId,
      step: step ? parseInt(step) : undefined,
      bracketEmpty: bracketEmpty === 'true',
    });
    return { code: 0, data };
  }

  @Get('all-markers')
  @ApiOperation({ summary: '全部设备标记（客户端聚合用）' })
  async allMarkers(
    @Query('status') status?: string,
    @Query('categoryId') categoryId?: string,
    @Query('step') step?: string,
    @Query('bracketEmpty') bracketEmpty?: string,
  ) {
    const data = await this.devicesService.allMarkers({
      status, categoryId,
      step: step ? parseInt(step) : undefined,
      bracketEmpty: bracketEmpty === 'true',
    });
    return { code: 0, data };
  }

  @Get('search')
  @ApiOperation({ summary: '设备名联想搜索' })
  async search(@Query('keyword') keyword: string) {
    const data = await this.devicesService.search(keyword);
    return { code: 0, data };
  }

  @Get('csv-template')
  @ApiOperation({ summary: '下载 CSV 导入模板' })
  async csvTemplate() {
    const csv = this.devicesService.generateCsvTemplate();
    return { code: 0, data: { csv, filename: '设备导入模板.csv' } };
  }

  @Get('csv-template-new-build')
  @ApiOperation({ summary: '下载新建设备导入模板' })
  async csvTemplateNewBuild() {
    const csv = this.devicesService.generateNewBuildCsvTemplate();
    return { code: 0, data: { csv, filename: '新建设备导入模板.csv' } };
  }

  @Get('step-counts')
  @ApiOperation({ summary: '各建设步骤设备数量（轻量）' })
  async stepCounts() {
    const data = await this.devicesService.stepCounts();
    return { code: 0, data };
  }

  @Get(':id')
  @ApiOperation({ summary: '设备详情' })
  async detail(@Param('id') id: string) {
    const data = await this.devicesService.detail(id);
    if (!data) throw new HttpException('设备不存在', HttpStatus.NOT_FOUND);
    return { code: 0, data };
  }

  @Post()
  @ApiOperation({ summary: '创建设备' })
  async create(@Body() body: any, @Request() req: any) {
    const data = await this.devicesService.create(body);
    return { code: 0, data, message: '创建成功' };
  }

  @Post('import')
  @ApiOperation({ summary: 'CSV 导入设备' })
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
        if (utf8.includes('\uFFFD') || /\uFFFD/.test(utf8)) {
          csvContent = iconv.decode(buf, 'gbk');
        } else {
          csvContent = utf8;
        }
      }
      const data = await this.devicesService.importCsv(csvContent);
      return { code: 0, data, message: `导入完成: 成功${data.success}条, 失败${data.failed}条` };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Post('import-new-build')
  @ApiOperation({ summary: 'CSV 导入新建设备（自动创建建设工单）' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async importNewBuild(@UploadedFile() file: Express.Multer.File, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    if (!file) throw new HttpException('请选择 CSV 文件', HttpStatus.BAD_REQUEST);
    try {
      let csvContent: string;
      const buf = file.buffer;
      if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) {
        csvContent = buf.toString('utf-8').slice(1);
      } else {
        const utf8 = buf.toString('utf-8');
        if (utf8.includes('\uFFFD') || /\uFFFD/.test(utf8)) {
          csvContent = iconv.decode(buf, 'gbk');
        } else {
          csvContent = utf8;
        }
      }
      const data = await this.devicesService.importNewBuildDevices(csvContent, req.user.userId);
      return { code: 0, data, message: `导入完成: 成功${data.success}台设备, 生成${data.ticketNos?.length || 0}个建设工单` };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Put(':id/photos')
  @ApiOperation({ summary: '更新设备照片/坐标（技术员可用）' })
  async updatePhotos(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    const allowedFields = ['referencePhoto', 'powerPhoto', 'longitude', 'latitude'];
    const updateData: any = {};
    for (const f of allowedFields) {
      if (body[f] !== undefined) updateData[f] = body[f];
    }
    if (Object.keys(updateData).length === 0) throw new HttpException('无有效字段', HttpStatus.BAD_REQUEST);
    const data = await this.devicesService.update(id, updateData);
    return { code: 0, data, message: '更新成功' };
  }

  @Put(':id')
  @ApiOperation({ summary: '更新设备' })
  async update(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    const data = await this.devicesService.update(id, body);
    return { code: 0, data, message: '更新成功' };
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除设备' })
  async delete(@Param('id') id: string, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
    try {
      await this.devicesService.delete(id);
      return { code: 0, message: '删除成功' };
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Get(':id/history')
  @ApiOperation({ summary: '设备工单历史' })
  async getTicketHistory(@Param('id') id: string) {
    const data = await this.devicesService.getTicketHistory(id);
    return { code: 0, data };
  }

}