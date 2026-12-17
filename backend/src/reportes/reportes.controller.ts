import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Auth } from '../common/auth.decorator';
import { dibujarPdf } from './pdf';
import { ReportesService } from './reportes.service';

@ApiTags('Dashboard')
@Auth('administrador')
@Controller('dashboard')
export class DashboardController {
  constructor(private s: ReportesService) {}

  @Get()
  @ApiOperation({ summary: 'Cantidades y productos por categoría, calculados en PostgreSQL' })
  resumen() { return this.s.dashboard(); }
}

@ApiTags('Reportes y estadísticas')
@Auth('administrador')
@Controller('reportes')
export class ReportesController {
  constructor(private s: ReportesService) {}

  @Get(':tipo')
  @ApiOperation({ summary: 'Datos del reporte y serie estadística (productos, categorías, usuarios, accesos)' })
  @ApiQuery({ name: 'desde', required: false, description: 'AAAA-MM-DD' }) @ApiQuery({ name: 'hasta', required: false, description: 'AAAA-MM-DD' })
  datos(@Param('tipo') tipo: string, @Query('desde') d?: string, @Query('hasta') h?: string) {
    return this.s.generar(tipo, d, h);
  }

  @Get(':tipo/pdf')
  @ApiOperation({ summary: 'Descarga el reporte en PDF (con gráfico de barras)' })
  @ApiQuery({ name: 'desde', required: false }) @ApiQuery({ name: 'hasta', required: false })
  async pdf(@Param('tipo') tipo: string, @Res() res: any, @Query('desde') d?: string, @Query('hasta') h?: string, @Query('modo') modo?: string, @Query('evento') ev?: string) {
    const r = await this.s.generar(tipo, d, h, ev);
    const disposicion = modo === 'ver' ? 'inline' : 'attachment';
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `${disposicion}; filename="reporte-${tipo}.pdf"` });
    const doc = dibujarPdf(r);
    doc.pipe(res);
    doc.end();
  }
}
