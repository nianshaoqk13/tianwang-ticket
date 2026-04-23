import { Injectable, UnauthorizedException, ConflictException, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  private generateToken(userId: string, role: string) {
    return this.jwtService.sign({ userId, role });
  }

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username }, select: { id: true, username: true, password: true, realName: true, role: true, avatar: true, phone: true, department: true, isActive: true, permissionGroup: true, wxOpenId: true } });
    if (!user || !user.isActive) throw new UnauthorizedException('用户名或密码错误');

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new UnauthorizedException('用户名或密码错误');

    const permGroupName = user.permissionGroup ? await this.getPermissionGroupName(user.permissionGroup) : null;
    return {
      token: this.generateToken(user.id, user.role),
      user: {
        id: user.id, username: user.username, realName: user.realName,
        role: user.role, avatar: user.avatar, phone: user.phone, department: user.department,
        permissionGroup: user.permissionGroup, permissionGroupName: permGroupName,
      },
    };
  }

  async register(data: { username: string; password: string; realName: string; phone?: string; department?: string }) {
    const exists = await this.prisma.user.findUnique({ where: { username: data.username } });
    if (exists) throw new ConflictException('用户名已存在');

    const hashed = await bcrypt.hash(data.password, 10);
    const user = await this.prisma.user.create({
      data: { ...data, password: hashed },
    });

    return {
      token: this.generateToken(user.id, user.role),
      user: { id: user.id, username: user.username, realName: user.realName, role: user.role, permissionGroup: null, permissionGroupName: null },
    };
  }

  async wxLogin(code: string, realName?: string, phone?: string) {
    const appId = process.env.WX_APPID;
    const secret = process.env.WX_SECRET;
    if (!appId || !secret) throw new BadRequestException('微信登录未配置');

    this.logger.log(`微信登录请求: appId=${appId.substring(0,6)}***, code=${code.substring(0,6)}***`);

    const res = await fetch(
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${secret}&js_code=${code}&grant_type=authorization_code`,
    );
    const wxData: any = await res.json();

    if (wxData.errcode) {
      this.logger.error(`微信API错误: errcode=${wxData.errcode}, errmsg=${wxData.errmsg}`);
      throw new UnauthorizedException(`微信授权失败: ${wxData.errmsg || wxData.errcode}`);
    }

    if (!wxData.openid) {
      this.logger.error(`微信API无openid返回: ${JSON.stringify(wxData)}`);
      throw new UnauthorizedException('微信授权失败');
    }

    this.logger.log(`微信登录成功: openid=${wxData.openid.substring(0,8)}***`);

    let user = await this.prisma.user.findUnique({ where: { wxOpenId: wxData.openid }, select: { id: true, username: true, password: true, realName: true, role: true, avatar: true, phone: true, department: true, isActive: true, permissionGroup: true, wxOpenId: true } });
    if (!user) {
      // 自动创建微信用户账号
      const wxUsername = `wx_${wxData.openid.substring(0, 8)}`;
      const hashed = await bcrypt.hash(wxData.openid.substring(0, 12), 10);
      user = await this.prisma.user.create({
        data: {
          username: wxUsername,
          password: hashed,
          realName: realName || '微信用户',
          phone: phone || null,
          wxOpenId: wxData.openid,
          role: 'TECHNICIAN',
          isActive: true,
        },
      });
      this.logger.log(`自动创建微信用户: ${wxUsername}, openid=${wxData.openid.substring(0,8)}***`);
      return {
        token: this.generateToken(user.id, user.role),
        user: {
          id: user.id, username: user.username, realName: user.realName,
          role: user.role, avatar: user.avatar, phone: user.phone, department: user.department,
          permissionGroup: null, permissionGroupName: null,
        },
        isNewUser: true,
      };
    }

    const isWxAccount = user.username.startsWith('wx_');
    const permGroupName = user.permissionGroup ? await this.getPermissionGroupName(user.permissionGroup) : null;

    return {
      token: this.generateToken(user.id, user.role),
      user: {
        id: user.id, username: user.username, realName: user.realName,
        role: user.role, avatar: user.avatar, phone: user.phone, department: user.department,
        permissionGroup: user.permissionGroup, permissionGroupName: permGroupName,
      },
      isWxAccount,
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, username: true, realName: true, role: true,
        avatar: true, phone: true, department: true, permissionGroup: true, isActive: true, createdAt: true,
      },
    });
    if (!user) throw new NotFoundException('用户不存在');
    return user;
  }

  async updateProfile(userId: string, data: { realName?: string; phone?: string; department?: string; avatar?: string }) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, username: true, realName: true, role: true, avatar: true, phone: true, department: true },
    });
  }

  async bindWxAccount(code: string, username: string, password: string) {
    const appId = process.env.WX_APPID;
    const secret = process.env.WX_SECRET;
    if (!appId || !secret) throw new BadRequestException('微信登录未配置');

    // Verify system account credentials
    const user = await this.prisma.user.findUnique({ where: { username }, select: { id: true, username: true, password: true, realName: true, role: true, avatar: true, phone: true, department: true, isActive: true, permissionGroup: true, wxOpenId: true } });
    if (!user || !user.isActive) throw new UnauthorizedException('用户名或密码错误');
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new UnauthorizedException('用户名或密码错误');

    // Get WeChat openid
    const res = await fetch(
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${secret}&js_code=${code}&grant_type=authorization_code`,
    );
    const wxData: any = await res.json();
    if (wxData.errcode) {
      this.logger.error(`微信绑定API错误: errcode=${wxData.errcode}, errmsg=${wxData.errmsg}`);
      throw new UnauthorizedException(`微信授权失败: ${wxData.errmsg || wxData.errcode}`);
    }
    if (!wxData.openid) throw new UnauthorizedException('微信授权失败');

    // Check if already bound to another account
    const existing = await this.prisma.user.findUnique({ where: { wxOpenId: wxData.openid } });
    if (existing && existing.id !== user.id) {
      // 如果是临时 wx_ 账号，允许转移绑定
      if (existing.username.startsWith('wx_')) {
        this.logger.log(`转移微信绑定: 从临时账号 ${existing.username} 到 ${user.username}`);
        // 清除临时账号的 openid
        await this.prisma.user.update({ where: { id: existing.id }, data: { wxOpenId: null } });
        // 可选：禁用临时账号
        await this.prisma.user.update({ where: { id: existing.id }, data: { isActive: false } });
      } else {
        throw new ConflictException('该微信已绑定其他账号');
      }
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { wxOpenId: wxData.openid } });

    const permGroupName = user.permissionGroup ? await this.getPermissionGroupName(user.permissionGroup) : null;
    return {
      token: this.generateToken(user.id, user.role),
      user: {
        id: user.id, username: user.username, realName: user.realName,
        role: user.role, avatar: user.avatar, phone: user.phone, department: user.department,
        permissionGroup: user.permissionGroup, permissionGroupName: permGroupName,
      },
    };
  }

  private async getPermissionGroupName(groupId: string): Promise<string | null> {
    try {
      const config = await this.prisma.systemConfig.findUnique({ where: { key: 'permissionGroups' } });
      if (!config) return null;
      const groups = JSON.parse(config.value);
      const g = groups.find((x: any) => x.id === groupId);
      return g ? g.name : null;
    } catch { return null; }
  }
}
