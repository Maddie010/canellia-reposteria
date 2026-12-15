import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DbService } from './db.service';

@ApiTags('Sistema')
@Controller('health')
export class HealthController {
  constructor(private db: DbService) {}

  @Get()
  async estado() {
    await this.db.query('SELECT 1');
    return { ok: true, servicio: 'canellia-api', hora: new Date().toISOString() };
  }
}
