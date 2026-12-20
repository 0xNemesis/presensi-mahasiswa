import 'dotenv/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { ThrottlerExceptionFilter } from './common/throttler-exception.filter.js';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // 1. Security headers HTTP (W14 Slide 12)
  app.use(helmet());

  // 2. CORS eksplisit dari environment variable CORS_ORIGIN, bukan wildcard '*' (W14 Slide 12 & 24)
  const rawCorsOrigin = configService.getOrThrow<string>('CORS_ORIGIN');
  const corsOrigins = rawCorsOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // 3. Validasi request body global menggunakan class-validator
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 4. Pesan ramah untuk 429 Too Many Requests
  app.useGlobalFilters(new ThrottlerExceptionFilter());

  // 5. Graceful shutdown agar koneksi DB ditutup rapi saat instance PaaS diganti (W14 Slide 7)
  app.enableShutdownHooks();

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);
  logger.log(
    `Server Presensi Backend berjalan di port ${port} | CORS origins: ${corsOrigins.join(', ')}`,
  );
}

await bootstrap();
