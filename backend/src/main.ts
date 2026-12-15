import 'reflect-metadata';
import * as fs from 'fs';
import * as path from 'path';
import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { json, urlencoded } from 'express';
import { execSync } from 'child_process';
import helmet from 'helmet';

function loadEnvFile(): void {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(__dirname, '..', '.env'),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    try {
      const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx <= 0) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (key && process.env[key] === undefined) {
          process.env[key] = val;
        }
      }
      break;
    } catch {
      // Ignore unreadable .env and fall back to process environment
    }
  }
}

loadEnvFile();

function ensurePortFree(port: number) {
  if (process.platform !== 'win32') {
    try {
      execSync(`lsof -ti :${port} | xargs kill -9`, { stdio: 'ignore' });
    } catch {}
    return;
  }
  try {
    const out = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
    const lines = out.trim().split('\n');
    const myPid = process.pid.toString();
    const pids = new Set<string>();
    for (const line of lines) {
      if (line.includes('LISTENING')) {
        const parts = line.trim().split(/\s+/);
        const pid = parts[parts.length - 1];
        if (pid && pid !== '0' && pid !== myPid) {
          pids.add(pid);
        }
      }
    }
    for (const pid of pids) {
      try {
        execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
      } catch {}
    }
  } catch {}
}

const logger = new Logger('Bootstrap');

async function bootstrap() {
  const isProd = process.env.NODE_ENV === 'production';
  const PORT = Number(process.env.PORT) || 4000;
  if (!isProd) {
    ensurePortFree(PORT);
  }

  const app = await NestFactory.create(AppModule);

  app.enableShutdownHooks();
  // Behind Nginx / an AWS load balancer, use the real client IP for rate limiting.
  const proxyHops = Number(process.env.TRUST_PROXY ?? (isProd ? 1 : 0));
  if (proxyHops > 0) {
    app.getHttpAdapter().getInstance().set('trust proxy', proxyHops);
  }
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.useGlobalPipes(new ValidationPipe({ transform: true, forbidUnknownValues: false }));

  app.use(json({ limit: '5mb' }));
  app.use(urlencoded({ extended: true, limit: '5mb' }));

  const extraOrigins = (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (extraOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (
        !isProd &&
        (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ||
          /^https?:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)\d+\.\d+(:\d+)?$/i.test(origin))
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Authorization,Accept',
    credentials: true,
  });

  app.setGlobalPrefix('api');

  try {
    await app.listen(PORT, '0.0.0.0');
    logger.log(`✨ PlanZoo Shared Backend API is running on http://localhost:${PORT}/api`);
  } catch (err: any) {
    if (!isProd && err?.code === 'EADDRINUSE') {
      logger.warn(`⚠️ Port ${PORT} busy, retrying after free...`);
      ensurePortFree(PORT);
      await new Promise((r) => setTimeout(r, 1000));
      await app.listen(PORT, '0.0.0.0');
      logger.log(`✨ PlanZoo Shared Backend API is running on http://localhost:${PORT}/api`);
      return;
    }
    throw err;
  }
}

bootstrap().catch((err) => {
  new Logger('Bootstrap').error('Fatal bootstrap error:', err);
  // Exit non-zero so systemd / PM2 / Docker see the failure and restart or alert.
  process.exit(1);
});
