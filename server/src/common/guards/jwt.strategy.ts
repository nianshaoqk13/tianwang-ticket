import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        // Fallback: extract from ?token= query param (for window.open exports)
        (request) => request.query?.token || null,
      ]),
      secretOrKey: process.env.JWT_SECRET || 'default-secret',
      passReqToCallback: false,
    });
  }

  async validate(payload: { userId: string; role: string }) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, role: true, isActive: true, realName: true, username: true },
    });
    if (!user || !user.isActive) return null;
    return { userId: user.id, role: user.role, realName: user.realName, username: user.username };
  }
}
