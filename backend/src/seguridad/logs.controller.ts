import { Controller, Delete, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Auth } from '../common/auth.decorator';
import { LogsService } from './logs.service';

@ApiTags('Seguridad y log de accesos')
@Auth('administrador')
@Controller('logs')
export class LogsController {
  constructor(private s: LogsService) {}

  @Get()
  @ApiOperation({ summary: 'Log de accesos: usuario, IP, evento (ingreso/salida/...), navegador, fecha y hora' })
  @ApiQuery({ name: 'evento', required: false }) @ApiQuery({ name: 'usuario', required: false })
  @ApiQuery({ name: 'ip', required: false }) @ApiQuery({ name: 'navegador', required: false })
  @ApiQuery({ name: 'desde', required: false, description: 'AAAA-MM-DD' }) @ApiQuery({ name: 'hasta', required: false, description: 'AAAA-MM-DD' })
  @ApiQuery({ name: 'pagina', required: false }) @ApiQuery({ name: 'limite', required: false })
  listar(@Query() q: any) { return this.s.listar(q); }

  @Get('resumen') @ApiOperation({ summary: 'Contadores: ingresos de hoy, intentos fallidos y bloqueos' })
  resumen() { return this.s.resumen(); }

  @Get('bloqueos') @ApiOperation({ summary: 'Cuentas bloqueadas ahora por intentos fallidos' })
  bloqueados() { return this.s.bloqueados(); }

  @Delete('bloqueos/:email') @ApiOperation({ summary: 'Desbloquear una cuenta manualmente' })
  desbloquear(@Param('email') email: string) { return this.s.desbloquear(email); }
}
