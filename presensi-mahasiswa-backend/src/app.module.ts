import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import Joi from 'joi';
import { AiModule } from './ai/ai.module.js';
import { AuthModule } from './auth/auth.module.js';
import { HealthController } from './health/health.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { StudentsModule } from './students/students.module.js';

@Module({
  imports: [
    // Validasi konfigurasi gagal cepat (Fail-Fast) saat boot (W14 Slide 10)
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        DATABASE_URL: Joi.string().required(),
        DIRECT_URL: Joi.string().required(),
        JWT_SECRET: Joi.string().min(32).required(),
        CORS_ORIGIN: Joi.string().required(),
        GROQ_API_KEY: Joi.string().required(),
        GROQ_MODEL: Joi.string().default('openai/gpt-oss-20b'),
        AUTH_USERNAME: Joi.string().min(3).required(),
        AUTH_PASSWORD: Joi.string().min(6).required(),
        PORT: Joi.number().default(3000),
      }).prefs({ abortEarly: false }),
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 30,
      },
    ]),
    PrismaModule,
    AuthModule,
    StudentsModule,
    AiModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
