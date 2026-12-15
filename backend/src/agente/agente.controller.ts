import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AgenteService } from './agente.service';
import { ChatDto } from './agente.dto';

@ApiTags('Agente inteligente')
@Controller('agente')
export class AgenteController {
  constructor(private s: AgenteService) {}

  @Post('chat')
  @HttpCode(200)
  @ApiOperation({ summary: 'Asistente de la pastelería: responde con el catálogo real (IA con ANTHROPIC_API_KEY; sin clave, modo básico)' })
  chat(@Body() d: ChatDto) {
    return this.s.chat(d);
  }
}
