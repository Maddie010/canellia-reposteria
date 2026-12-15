import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { DbService } from './db.service';
import { HealthController } from './health.controller';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { CaptchaService } from './auth/captcha.service';
import { MailService } from './auth/mail.service';
import { ProductosController, CategoriasController } from './catalogo/catalogo.controller';
import { CatalogoService } from './catalogo/catalogo.service';
import { LogsController } from './seguridad/logs.controller';
import { LogsService } from './seguridad/logs.service';
import { ReportesController } from './reportes/reportes.controller';
import { ReportesService } from './reportes/reportes.service';
import { AgenteController } from './agente/agente.controller';
import { AgenteService } from './agente/agente.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      global: true,
      useFactory: () => ({
        secret: process.env.JWT_SECRET,
        signOptions: { expiresIn: (process.env.JWT_EXPIRA || '8h') as any },
      }),
    }),
  ],
  controllers: [HealthController, AuthController, ProductosController, CategoriasController, LogsController, ReportesController, AgenteController],
  providers: [DbService, AuthService, CaptchaService, MailService, CatalogoService, LogsService, ReportesService, AgenteService],
})
export class AppModule {}
