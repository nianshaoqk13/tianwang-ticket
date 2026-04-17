import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  private generateToken(userId: string, role: string) {
    return this.jwtService.sign({ userId, role });
  }

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user || !user.isActive) throw new Error('用户名或密码错误');

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new Error('用户名或密码错误');

    return {
      token: this.generateToken(user.id, user.role),
      user: {
        id: user.id, username: user.username, realName: user.realName,
        role: user.role, avatar: user.avatar, phone: user.phone, department: user.department,
      },
    };
  }

  async register(data: { username: string; password: string; realName: string; phone?: string; department?: string }) {
    const exists = await this.prisma.user.findUnique({ where: { username: data.username } });
    if (exists) throw new Error('用户名已存在');

    const hashed = await bcrypt.hash(data.password, 10);
    const user = await this.prisma.user.create({
      data: { ...data, password: hashed },
    });

    return {
      token: this.generateToken(user.id, user.role),
      user: { id: user.id, username: user.username, realName: user.realName, role: user.role },
    };
  }

  async wxLogin(code: string, realName?: string, phone?: string) {
    const appId = process.env.WX_APPID;
    const secret = process.env.WX_SECRET;
    if (!appId || !secret) throw new Error('微信登录未配置');

    const res = await fetch(
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${secret}&js_code=${code}&grant_type=authorization_code`,
    );
    const wxData: any = await res.json();
    if (!wxData.openid) throw new Error('微信授权失败');

    let user = await this.prisma.user.findUnique({ where: { wxOpenId: wxData.openid } });
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          username: `wx_${wxData.openid.slice(0, 8)}`,
          password: await bcrypt.hash(wxData.openid, 10),
          realName: realName || '微信用户',
          phone,
          wxOpenId: wxData.openid,
          role: 'TECHNICIAN',
        },
      });
    }

    return {
      token: this.generateToken(user.id, user.role),
      user: { id: user.id, realName: user.realName, role: user.role, phone: user.phone, avatar: user.avatar },
    };
  }

  async getProfile(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true, realName: true, role: true, phone: true, avatar: true, department: true },
    });
  }

  async updateProfile(userId: string, data: { realName?: string; phone?: string; avatar?: string }) {
    return this.prisma.user.update({ where: { id: userId }, data });
  }
}
