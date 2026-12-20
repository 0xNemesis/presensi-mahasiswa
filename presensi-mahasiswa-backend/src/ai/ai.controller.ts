import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { ParsePresensiDto } from './dto/parse-presensi.dto.js';

/**
 * Endpoint proxy ber-autentikasi (pola BFF) untuk AI Presensi Composer.
 * Lapis proteksi:
 * 1. JwtAuthGuard (API2: menolak pengguna tanpa token valid -> 401)
 * 2. ThrottlerGuard + @Throttle (API4 & LLM10: maks 10 request/menit -> 429)
 * 3. ParsePresensiDto via ValidationPipe (Pintu A: 3-500 karakter -> 400)
 * 4. AiService + normalizePresensiOutput (Pintu B: validasi output & fallback)
 */
@UseGuards(JwtAuthGuard, ThrottlerGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('parse-presensi')
  @HttpCode(HttpStatus.OK)
  parsePresensi(@Body() dto: ParsePresensiDto) {
    return this.aiService.parsePresensi(dto.text);
  }
}
