// src/main.ts
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { PrismaExceptionFilter } from './prisma/prisma-exception.filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new PrismaExceptionFilter());
  const config = new DocumentBuilder()
    .setTitle('API Academia - Proyecto Grupal 7')
    .setDescription('Documentación de la API de gestión académica')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
      customJsStr: `
      setInterval(() => {
        const auth = localStorage.getItem('authorized');
        const topbar = document.querySelector('.topbar-wrapper');
        if (!topbar) return;
        let badge = document.getElementById('user-session-badge');
        if (!badge) {
          badge = document.createElement('span');
          badge.id = 'user-session-badge';
          badge.style.cssText = 'color:#fff;margin-left:auto;font-family:sans-serif;font-size:13px;background:#1b1b1b;padding:6px 12px;border-radius:6px;';
          topbar.appendChild(badge);
        }
        if (auth) {
          try {
            const parsed = JSON.parse(auth);
            const token = parsed.bearer?.value;
            const payload = JSON.parse(atob(token.split('.')[1]));
            badge.style.color = '#49cc90'; // Verde oficial del botón Authorize
            badge.style.border = '1px solid #49cc90'; // Opcional: borde verde a juego
            badge.textContent = '👤 ' + (payload.ecorreo || payload.sub) + ' (' + payload.rol || payload.role + ')';
            return;
          } catch (e) {}
        }
        badge.style.color = '#fff';
        badge.style.border = 'none';
        badge.textContent = '🔒 No autenticado';
      }, 1000);
    `,
  });
  await app.listen(process.env.PORT ?? 3000);
  const port = process.env.PORT ?? 3000;
  console.log(`\nSERVIDOR CORRIENDO EN: http://localhost:${port}`);
  console.log(`SWAGGER UI DISPONIBLE EN: http://localhost:${port}/api/docs`);
}
await bootstrap();