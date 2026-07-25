import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { PrismaService } from 'src/prisma/prisma.service';
import { MailService } from 'src/mail/mail.service';
import { MailProducer } from 'src/mail/mail.producer';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import * as bcrypt from 'bcrypt';
import { RefreshOtpDto } from './dto/refresh-otp.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private mailProducer: MailProducer,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new BadRequestException('Email already in Use.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        passwordHash,
        role: dto.role,
      },
    });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.emailVerification.create({
      data: {
        otp,
        userId: user.id,
        expiresAt,
      },
    });

    await this.mailProducer.enqueueVerifyEmail(user.email, otp);

    return { message: 'Registered Successfully,Check You email for OTP' };
  }

  async verifyEmail(dto: VerifyEmailDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) {
      throw new BadRequestException('Email Not Rigistered.');
    }

    const record = await this.prisma.emailVerification.findFirst({
      where: {
        userId: user.id,
        otp: dto.otp,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    if (!record) throw new BadRequestException('Invalid OTP');
    if (record.expiresAt < new Date())
      throw new BadRequestException('OTP expired');

    await this.prisma.user.update({
      where: { id: user.id },
      data: { isEmailVerified: true },
    });

    await this.prisma.emailVerification.deleteMany({
      where: { userId: user.id },
    });

    await this.mailProducer.enqueueWelcome(user.email, user.name);

    return { message: 'Email verified successfully' };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const passwordMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatch) throw new UnauthorizedException('Invalid credentials');

    if (!user.isEmailVerified)
      throw new UnauthorizedException('Please verify your email first');

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    return tokens;
  }

  async refresh(token: string) {
    let payload: any;
    try {
      payload = this.jwt.verify(token, {
        secret: process.env.JWT_REFRESH_SECRET,
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const stored = await this.prisma.refreshToken.findFirst({
      where: { token, userId: payload.sub },
    });
    if (!stored) throw new UnauthorizedException('Refresh token not found');
    if (stored.expiresAt < new Date())
      throw new UnauthorizedException('Refresh token expired');

    await this.prisma.refreshToken.delete({ where: { id: stored.id } });

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user) throw new UnauthorizedException('User not found');
    return this.generateTokens(user.id, user.email, user.role);
  }

  async logout(token: string) {
    if (!token) {
      throw new BadRequestException('Refresh token is required');
    }
    const result = await this.prisma.refreshToken.deleteMany({
      where: { token },
    });

    if (result.count === 0) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    return { message: 'Logged out successfully' };
  }

  private async generateTokens(userId: number, email: string, role: string) {
    const payload = { sub: userId, email, role };

    const accessToken = this.jwt.sign(payload, {
      secret: process.env.JWT_ACCESS_SECRET,
      expiresIn: process.env
        .JWT_ACCESS_EXPIRES_IN as JwtSignOptions['expiresIn'],
    });

    const refreshToken = this.jwt.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: process.env
        .JWT_REFRESH_EXPIRES_IN as JwtSignOptions['expiresIn'],
    });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.prisma.refreshToken.create({
      data: { token: refreshToken, userId, expiresAt },
    });

    return { accessToken, refreshToken };
  }

  async refreshOtp(dto: RefreshOtpDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) {
      throw new NotFoundException('Email Not Rigistered.');
    }

    await this.prisma.emailVerification.deleteMany({
      where: { userId: user.id },
    });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.emailVerification.create({
      data: {
        otp,
        userId: user.id,
        expiresAt,
      },
    });

    await this.mailProducer.enqueueVerifyEmail(user.email, otp);

    return { message: 'Check You email for thr new OTP' };
  }
}
