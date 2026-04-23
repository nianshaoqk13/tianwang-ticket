import { Controller, Get, Put, Post, Delete, Param, Body, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from './common/guards/auth.guard';
import { PrismaService } from './common/prisma.service';

// ========== 完整的功能权限定义 ==========
const DEFAULT_PERMISSIONS = {
  // 数据看板
  dashboard: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'],
  // 工单管理
  tickets: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'],
  ticketCreate: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
  ticketAssign: ['ADMIN', 'MANAGER'],
  ticketClose: ['ADMIN', 'MANAGER'],
  ticketReopen: ['ADMIN', 'MANAGER'],
  // 设备管理
  devices: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'],
  deviceCreate: ['ADMIN', 'MANAGER'],
  deviceDelete: ['ADMIN'],
  deviceImport: ['ADMIN', 'MANAGER'],
  deviceCategories: ['ADMIN', 'MANAGER'],
  // 设备地图
  map: ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'],
  // 库存管理
  inventory: ['ADMIN', 'MANAGER'],
  inventoryTransactions: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
  inventoryOutbound: ['ADMIN', 'MANAGER'],
  inventoryTransfer: ['ADMIN', 'MANAGER'],
  inventoryStocktaking: ['ADMIN', 'MANAGER'],
  inventoryRequisition: ['ADMIN', 'MANAGER'],
  inventoryTechnicianReq: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
  // 报销管理
  expenses: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
  expenseCreate: ['ADMIN', 'MANAGER', 'TECHNICIAN'],
  expenseApprove: ['ADMIN', 'MANAGER'],
  // 报表
  reports: ['ADMIN', 'MANAGER'],
  // 员工管理
  users: ['ADMIN', 'MANAGER'],
  userCreate: ['ADMIN'],
  userDelete: ['ADMIN'],
  // 操作日志
  logs: ['ADMIN', 'MANAGER'],
};

// ========== 功能权限元数据（用于前端展示） ==========
const PERMISSION_META = [
  { group: '数据看板', items: [
    { key: 'dashboard', label: '查看看板', desc: '查看首页统计数据和图表' },
  ]},
  { group: '工单管理', items: [
    { key: 'tickets', label: '查看工单', desc: '查看工单列表和详情' },
    { key: 'ticketCreate', label: '创建工单', desc: '创建新的维修/维护工单' },
    { key: 'ticketAssign', label: '指派工单', desc: '将工单分配给技术员' },
    { key: 'ticketClose', label: '关闭工单', desc: '审核并关闭已完成的工单' },
    { key: 'ticketReopen', label: '重开工单', desc: '重新打开已关闭的工单' },
  ]},
  { group: '设备管理', items: [
    { key: 'devices', label: '查看设备', desc: '查看设备列表和详情' },
    { key: 'deviceCreate', label: '新增设备', desc: '创建新的设备记录' },
    { key: 'deviceDelete', label: '删除设备', desc: '删除设备记录' },
    { key: 'deviceImport', label: 'CSV导入', desc: '通过CSV批量导入设备' },
    { key: 'deviceCategories', label: '设备分类', desc: '管理设备区域和项目分类' },
  ]},
  { group: '设备地图', items: [
    { key: 'map', label: '查看地图', desc: '在地图上查看设备位置和状态' },
  ]},
  { group: '库存管理', items: [
    { key: 'inventory', label: '物料管理', desc: '管理物料清单和库存' },
    { key: 'inventoryTransactions', label: '出入库记录', desc: '查看库存操作明细' },
    { key: 'inventoryOutbound', label: '出库操作', desc: '出库领用、调拨出库' },
    { key: 'inventoryTransfer', label: '调拨管理', desc: '物料调拨和审批' },
    { key: 'inventoryStocktaking', label: '库存盘点', desc: '执行库存盘点和差异调整' },
    { key: 'inventoryRequisition', label: '领用审批', desc: '审批技术员的备件领用申请' },
    { key: 'inventoryTechnicianReq', label: '备件领用', desc: '技术员领用/退还备件' },
  ]},
  { group: '报销管理', items: [
    { key: 'expenses', label: '查看报销', desc: '查看报销单列表和详情' },
    { key: 'expenseCreate', label: '创建报销', desc: '创建新的报销申请' },
    { key: 'expenseApprove', label: '审批报销', desc: '审批报销单（批准/拒绝）' },
  ]},
  { group: '报表中心', items: [
    { key: 'reports', label: '查看报表', desc: '查看和导出各类统计报表' },
  ]},
  { group: '员工管理', items: [
    { key: 'users', label: '查看员工', desc: '查看员工列表和详情' },
    { key: 'userCreate', label: '新增员工', desc: '创建新的员工账号' },
    { key: 'userDelete', label: '禁用员工', desc: '禁用/删除员工账号' },
  ]},
  { group: '系统', items: [
    { key: 'logs', label: '操作日志', desc: '查看系统操作审计日志' },
  ]},
];

@ApiTags('权限配置')
@Controller('permissions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PermissionsController {
  constructor(private prisma: PrismaService) {}

  // ===== 权限配置（角色→功能映射） =====

  @Get()
  @ApiOperation({ summary: '获取权限配置' })
  async getPermissions() {
    let config = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } });
    if (!config) {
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
    const validRoles = ['ADMIN', 'MANAGER', 'TECHNICIAN', 'VIEWER'];
    for (const [key, roles] of Object.entries(body)) {
      if (!Array.isArray(roles)) throw new HttpException(`${key} 必须是数组`, HttpStatus.BAD_REQUEST);
      for (const role of roles) {
        if (!validRoles.includes(role)) throw new HttpException(`无效角色: ${role}`, HttpStatus.BAD_REQUEST);
      }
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
    // 先查用户是否绑定了权限组
    const user = await this.prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { role: true, permissionGroup: true },
    });

    // 如果有权限组，用权限组的权限
    if (user?.permissionGroup) {
      const groupsConfig = await this.prisma.systemConfig.findUnique({ where: { key: 'permissionGroups' } });
      if (groupsConfig) {
        const groups = JSON.parse(groupsConfig.value);
        const group = groups.find((g: any) => g.id === user.permissionGroup);
        if (group?.permissions) {
          return { code: 0, data: group.permissions, role: user.role, permissionGroup: group.name };
        }
      }
    }

    // 否则用角色权限
    let config = await this.prisma.systemConfig.findUnique({ where: { key: 'permissions' } });
    const permissions = config ? JSON.parse(config.value) : DEFAULT_PERMISSIONS;
    const userRole = user?.role || req.user.role;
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

  @Get('meta')
  @ApiOperation({ summary: '获取权限项元数据（分组+标签+说明）' })
  async getMeta() {
    return { code: 0, data: PERMISSION_META };
  }

  // ===== 自定义权限组 CRUD =====

  @Get('groups')
  @ApiOperation({ summary: '获取自定义权限组列表' })
  async getGroups() {
    const config = await this.prisma.systemConfig.findUnique({ where: { key: 'permissionGroups' } });
    return { code: 0, data: config ? JSON.parse(config.value) : [] };
  }

  @Post('groups')
  @ApiOperation({ summary: '创建权限组' })
  async createGroup(@Body() body: { name: string; description?: string; permissions: Record<string, boolean> }, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new HttpException('仅管理员可创建权限组', HttpStatus.FORBIDDEN);
    if (!body.name) throw new HttpException('权限组名称不能为空', HttpStatus.BAD_REQUEST);

    const config = await this.prisma.systemConfig.findUnique({ where: { key: 'permissionGroups' } });
    const groups = config ? JSON.parse(config.value) : [];

    const newGroup = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: body.name,
      description: body.description || '',
      permissions: body.permissions,
      createdAt: new Date().toISOString(),
    };
    groups.push(newGroup);

    await this.prisma.systemConfig.upsert({
      where: { key: 'permissionGroups' },
      update: { value: JSON.stringify(groups) },
      create: { key: 'permissionGroups', value: JSON.stringify(groups), description: '自定义权限组' },
    });
    return { code: 0, data: newGroup, message: '权限组已创建' };
  }

  @Put('groups/:id')
  @ApiOperation({ summary: '更新权限组' })
  async updateGroup(@Param('id') id: string, @Body() body: { name?: string; description?: string; permissions?: Record<string, boolean> }, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new HttpException('仅管理员可修改权限组', HttpStatus.FORBIDDEN);

    const config = await this.prisma.systemConfig.findUnique({ where: { key: 'permissionGroups' } });
    const groups = config ? JSON.parse(config.value) : [];
    const idx = groups.findIndex((g: any) => g.id === id);
    if (idx === -1) throw new HttpException('权限组不存在', HttpStatus.NOT_FOUND);

    if (body.name) groups[idx].name = body.name;
    if (body.description !== undefined) groups[idx].description = body.description;
    if (body.permissions) groups[idx].permissions = body.permissions;

    await this.prisma.systemConfig.update({
      where: { key: 'permissionGroups' },
      data: { value: JSON.stringify(groups) },
    });
    return { code: 0, data: groups[idx], message: '权限组已更新' };
  }

  @Delete('groups/:id')
  @ApiOperation({ summary: '删除权限组' })
  async deleteGroup(@Param('id') id: string, @Request() req: any) {
    if (req.user.role !== 'ADMIN') throw new HttpException('仅管理员可删除权限组', HttpStatus.FORBIDDEN);

    const config = await this.prisma.systemConfig.findUnique({ where: { key: 'permissionGroups' } });
    const groups = config ? JSON.parse(config.value) : [];
    const filtered = groups.filter((g: any) => g.id !== id);

    await this.prisma.systemConfig.update({
      where: { key: 'permissionGroups' },
      data: { value: JSON.stringify(filtered) },
    });
    return { code: 0, message: '权限组已删除' };
  }
}
