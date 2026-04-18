import { Controller, Get, Put, Body, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from './common/guards/auth.guard';
import { PrismaService } from './common/prisma.service';

// Default permission config
const DEFAULT_PERMISSIONS = {
  // 功能模块权限 (哪些角色可以访问)
  dashboard: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'],
  tickets: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'],
  ticketCreate: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
  ticketAssign: ['ADMIN', 'MANAGER'],
  ticketClose: ['ADMIN', 'MANAGER'],
  ticketReopen: ['ADMIN', 'MANAGER'],
  devices: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'],
  deviceCreate: ['ADMIN', 'MANAGER'],
  deviceDelete: ['ADMIN'],
  deviceImport: ['ADMIN', 'MANAGER'],
  map: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'],
  inventory: ['ADMIN', 'MANAGER'],
  inventoryTransactions: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
  inventoryOutbound: ['ADMIN', 'MANAGER'],
  inventoryTechnicianReq: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
  reports: ['ADMIN', 'MANAGER'],
  users: ['ADMIN', 'MANAGER'],
  userCreate: ['ADMIN'],
  userDelete: ['ADMIN'],
  logs: ['ADMIN', 'MANAGER'],
};

@ApiTags('权限配置')
@Controller('permissions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PermissionsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: '获取权限配置' })
  async getPermissions() {
    let config = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } });
    if (!config) {
      // Initialize with defaults
      config = await this.prisma.systemConfig.create({
        data: { key: 'permissions', value: JSON.stringify(DEFAULT_PERMISSIONS), description: '系统权限配置' },
      });
    }
    return { code: 0, data: JSON.parse(config.value) };
  }

  @Put()
  @ApiOperation({ summary: '更新权限配置' })
  async updatePermissions(@Body() body: any, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new HttpException('仅管理员可修改权限', HttpStatus.FORBIDDEN);
    
    // Validate: each value must be an array of valid roles
    const validRoles = ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'];
    for (const [key, roles] of Object.entries(body)) {
      if (!Array.isArray(roles)) throw new HttpException(`${key} 必须是数组`, HttpStatus.BAD_REQUEST);
      for (const role of roles) {
        if (!validRoles.includes(role)) throw new HttpException(`无效角色: ${role}`, HttpStatus.BAD_REQUEST);
      }
      // ADMIN always has access
      if (!roles.includes('ADMIN')) roles.push('ADMIN');
    }

    await this.prisma.systemConfig.upsert({
      where: { key: 'permissions' },
      update: { value: JSON.stringify(body) },
      create: { key: 'permissions', value: JSON.stringify(body), description: '系统权限配置' },
    });

    return { code: 0, data: body, message: '权限配置已更新' };
  }

  @Get('check')
  @ApiOperation({ summary: '检查当前用户权限' })
  async checkPermissions(@Request() req: any) {
    let config = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } });
    const permissions = config ? JSON.parse(config.value) : DEFAULT_PERMISSIONS;
    const userRole = req.user.role;
    
    const userPermissions: Record<string, boolean> = {};
    for (const [key, roles] of Object.entries(permissions)) {
      userPermissions[key] = (roles as string[]).includes(userRole);
    }
    return { code: 0, data: userPermissions, role: userRole };
  }

  @Get('defaults')
  @ApiOperation({ summary: '获取默认权限配置' })
  async getDefaults() {
    return { code: 0, data: DEFAULT_PERMISSIONS };
  }
}
