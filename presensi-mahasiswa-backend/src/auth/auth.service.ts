import { timingSafeEqual } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private safeEquals(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) {
      return false;
    }
    return timingSafeEqual(bufA, bufB);
  }

  async login(dto: LoginDto) {
    const expectedUsername = this.configService.getOrThrow<string>('AUTH_USERNAME');
    const expectedPassword = this.configService.getOrThrow<string>('AUTH_PASSWORD');

    const usernameMatch = this.safeEquals(dto.username.trim(), expectedUsername);
    const passwordMatch = this.safeEquals(dto.password, expectedPassword);

    if (!usernameMatch || !passwordMatch) {
      throw new UnauthorizedException('Username atau password salah');
    }

    const payload = {
      sub: 'dosen-1',
      username: expectedUsername,
      role: 'dosen',
    };

    const secret = this.configService.getOrThrow<string>('JWT_SECRET');
    const accessToken = await this.jwtService.signAsync(payload, {
      secret,
      expiresIn: '2h',
    });

    return {
      accessToken,
      user: {
        username: expectedUsername,
        role: 'dosen',
      },
      expiresIn: '2h',
    };
  }
}
