import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { json, urlencoded } from 'express';
import { execSync } from 'child_process';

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

async function bootstrap() {
  const PORT = Number(process.env.PORT) || 4000;
  ensurePortFree(PORT);

  const app = await NestFactory.create(AppModule);

  app.enableShutdownHooks();

  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ extended: true, limit: '50mb' }));

  const extraOrigins = (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ||
        /^https?:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)\d+\.\d+(:\d+)?$/i.test(origin) ||
        extraOrigins.includes(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy'), false);
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Authorization,Accept',
    credentials: true,
  });

  app.setGlobalPrefix('api');

  try {
    await app.listen(PORT, '0.0.0.0');
    console.log(`✨ PlanZoo Shared Backend API is running on http://localhost:${PORT}/api`);
  } catch (err: any) {
    if (err?.code === 'EADDRINUSE') {
      console.warn(`⚠️ Port ${PORT} busy, retrying after free...`);
      ensurePortFree(PORT);
      await new Promise((r) => setTimeout(r, 1000));
      await app.listen(PORT, '0.0.0.0');
      console.log(`✨ PlanZoo Shared Backend API is running on http://localhost:${PORT}/api`);
      return;
    }
    throw err;
  }
}

bootstrap().catch((err) => {
  console.error('Fatal bootstrap error:', err);
});
