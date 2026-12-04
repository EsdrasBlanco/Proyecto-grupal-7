// src/matricula/interceptors/auditoria-matricula.interceptor.ts

import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

@Injectable()
export class AuditoriaMatriculaInterceptor implements NestInterceptor {
  private readonly logger = new Logger('AuditoriaMatricula');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    const { method, originalUrl, user, params } = req;
    const inicio = Date.now();

    const actor = user
      ? `${user.ecorreo ?? `ID:${user.userId}`} (${user.rol})`
      : 'Usuario no autenticado';

    return next.handle().pipe(
      tap((respuesta: any) => {
        const duracion = Date.now() - inicio;

        // Registrar con mayor detalle las operaciones que modifican datos (POST, PUT, DELETE)
        if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
          const matriculaId = respuesta?.id ?? params?.id ?? 'N/A';
          this.logger.log(
            `[AUDITORÍA] ${method} ${originalUrl} | Matrícula ID: ${matriculaId} | Usuario: ${actor} | ${duracion}ms`,
          );
        } else {
          this.logger.log(
            `[CONSULTA] ${method} ${originalUrl} | Usuario: ${actor} | ${duracion}ms`,
          );
        }
      }),
    );
  }
}