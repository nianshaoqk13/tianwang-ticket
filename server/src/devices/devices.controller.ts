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
  async mapDevices(@Query('keyword') keyword?: string) {
    const data = await this.devicesService.mapDevices(keyword);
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
    if (!['ADMIN', 'MANAGER'].includes(req.user.role)) throw new HttpException('权限不足', HttpStatus.FORBIDDEN);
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
      // 自动检测编码：GBK/UTF-8/UTF-8 BOM
      let csvContent: string;
      const buf = file.buffer;
      // 检测 UTF-8 BOM
      if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) {
        csvContent = buf.toString('utf-8').slice(1); // 去掉 BOM
      } else {
        // 尝试 UTF-8 解码，检查是否有无效序列（U+FFFD 替换字符）
        const utf8 = buf.toString('utf-8');
        if (utf8.includes('\uFFFD') || /\uFFFD/.test(utf8)) {
          // UTF-8 解码失败，尝试 GBK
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
}
