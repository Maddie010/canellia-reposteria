import { Body, Controller, Get, HttpCode, Post, Put, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth, Sesion, Yo } from '../common/auth.decorator';
import { fuerza, ipDe } from '../common/utils';
import { AuthService } from './auth.service';
import { CaptchaService } from './captcha.service';
import { CambiarPasswordDto, FuerzaDto, LoginDto, OlvidoDto, RegistroDto, ResetDto, PerfilDto, CodigoDto } from './auth.dto';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService, private captcha: CaptchaService) {}

  @Get('captcha')
  @ApiOperation({ summary: 'Genera un CAPTCHA (imagen SVG en base64 + identificador)' })
  getCaptcha() {
    return this.captcha.generar();
  }

  @Post('password-fuerza')
  @HttpCode(200)
  @ApiOperation({ summary: 'Evalúa una contraseña: débil, intermedia o fuerte (no la guarda)' })
  evaluar(@Body() d: FuerzaDto) {
    return fuerza(d.password);
  }

  @Post('registro')
  @ApiOperation({ summary: 'Registra un cliente. Rechaza contraseñas débiles y guarda el hash bcrypt' })
  registro(@Body() d: RegistroDto, @Req() req: any) {
    return this.auth.registrar(d, ipDe(req), req.headers['user-agent']);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Inicia sesión: CAPTCHA, máximo 3 intentos y bloqueo temporal (423)' })
  login(@Body() d: LoginDto, @Req() req: any) {
    return this.auth.login(d, ipDe(req), req.headers['user-agent']);
  }

  @Post('logout')
  @HttpCode(200)
  @Auth()
  @ApiOperation({ summary: 'Cierra sesión y registra el evento de salida en el log de accesos' })
  logout(@Yo() s: Sesion, @Req() req: any) {
    return this.auth.salir(s.email, s.jti, s.exp, ipDe(req), req.headers['user-agent']);
  }

  @Get('me')
  @Auth()
  @ApiOperation({ summary: 'Datos del usuario con sesión' })
  me(@Yo() s: Sesion) {
    return this.auth.yo(s.sub);
  }

  @Put('perfil')
  @Auth()
  @ApiOperation({ summary: 'El usuario con sesión edita sus propios datos' })
  perfil(@Yo() s: Sesion, @Body() d: PerfilDto, @Req() req: any) {
    return this.auth.editarPerfil(s.sub, d, ipDe(req), req.headers['user-agent']);
  }

  @Post('olvido')
  @HttpCode(200)
  @ApiOperation({ summary: 'Olvidé mi contraseña: envía un código de 6 dígitos (vence en 10 min)' })
  olvido(@Body() d: OlvidoDto, @Req() req: any) {
    return this.auth.olvido(d.email, ipDe(req), req.headers['user-agent']);
  }

  @Post('verificar-codigo')
  @HttpCode(200)
  @ApiOperation({ summary: 'Comprueba el código de recuperación' })
  verificar(@Body() d: CodigoDto) {
    return this.auth.verificarCodigo(d);
  }

  @Post('reset')
  @HttpCode(200)
  @ApiOperation({ summary: 'Crea una nueva contraseña con el código recibido' })
  reset(@Body() d: ResetDto, @Req() req: any) {
    return this.auth.restablecer(d, ipDe(req), req.headers['user-agent']);
  }

  @Post('cambiar-password')
  @HttpCode(200)
  @Auth()
  @ApiOperation({ summary: 'Cambia la contraseña del usuario con sesión' })
  cambiar(@Yo() s: Sesion, @Body() d: CambiarPasswordDto, @Req() req: any) {
    return this.auth.cambiarPassword(s.sub, d, ipDe(req), req.headers['user-agent']);
  }
}
