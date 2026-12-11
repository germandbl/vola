import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { Public } from '../auth/public.decorator.js';
import { DATABASE, type Database } from '../database/database.module.js';

interface HealthStatus {
  status: 'ok';
  database: 'ok';
  uptimeSeconds: number;
  timestamp: string;
}

@Controller('health')
export class HealthController {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  // Público: lo consultan el monitor de disponibilidad y la plataforma del curso sin iniciar sesión.
  @Public()
  @Get()
  async check(): Promise<HealthStatus> {
    try {
      await this.database.execute(sql`select 1`);
    } catch (error) {
      throw new ServiceUnavailableException('The database is not responding', { cause: error });
    }
    return {
      status: 'ok',
      database: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}
