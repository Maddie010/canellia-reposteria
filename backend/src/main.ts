import 'dotenv/config'; 
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { prepararSecreto } from './common/secreto';

async function bootstrap() {
  await prepararSecreto(); // antes de crear la app: JWT y CAPTCHA lo usan
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Detrás de nginx / Kubernetes / Render: así req.ip trae la IP real del cliente.
  app.set('trust proxy', true);
  app.setGlobalPrefix('api');

  const origenes = (process.env.FRONTEND_URL || '').split(',').map(s => s.trim()).filter(Boolean);
  if (process.env.NODE_ENV === 'production' && origenes.length === 0) throw new Error('FRONTEND_URL debe definir los orígenes permitidos en producción.');
  app.enableCors({ origin: origenes.length ? origenes : (process.env.NODE_ENV === 'production' ? false : true), credentials: true });

  // Validación de todos los campos de entrada (DTO con class-validator).
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Documentación Swagger en /api/docs
  const config = new DocumentBuilder()
    .setTitle('CANELLIA API')
    .setDescription('API de la repostería CANELLIA: autenticación (CAPTCHA, bloqueo, recuperación), CRUD con eliminación lógica, reportes PDF y logs de acceso.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config), {
    swaggerOptions: { persistAuthorization: true },
  });

  const puerto = Number(process.env.PORT || 3000);
  await app.listen(puerto, '0.0.0.0');
  console.log(`CANELLIA API lista en http://localhost:${puerto}/api  ·  Swagger: /api/docs`);
}
bootstrap().catch(e => {
  console.error(`El backend no pudo iniciar: ${e.message}`);
  process.exit(1);
});
