import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { json, urlencoded } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ extended: true, limit: '50mb' }));

  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  app.setGlobalPrefix('api');

  const PORT = process.env.PORT || 4000;
  try {
    await app.listen(PORT);
    console.log(`✨ PlanZoo Shared Backend API is running on http://localhost:${PORT}/api`);
  } catch (err: any) {
    if (err?.code === 'EADDRINUSE') {
      console.warn(`⚠️ Port ${PORT} is already in use by another process. Attempting to free it...`);
      try {
        const { execSync } = require('child_process');
        if (process.platform === 'win32') {
          const out = execSync(`netstat -ano | findstr :${PORT}`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
          const lines = out.trim().split('\n');
          for (const line of lines) {
            if (line.includes('LISTENING')) {
              const pid = line.trim().split(/\s+/).pop();
              if (pid && pid !== process.pid.toString()) {
                execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
              }
            }
          }
        }
        await new Promise((r) => setTimeout(r, 800));
        await app.listen(PORT);
        console.log(`✨ PlanZoo Shared Backend API is running on http://localhost:${PORT}/api`);
        return;
      } catch (inner) {
        console.error(`❌ Could not auto-free port ${PORT}. Please check port ${PORT}:`, inner);
        process.exit(1);
      }
    }
    throw err;
  }
}

bootstrap();
