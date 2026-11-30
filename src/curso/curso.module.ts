import { Module } from '@nestjs/common';
import { CursoController } from './curso.controller.js';
import { CursoService } from './curso.service.js';
import { AulaModule } from '../aula/aula.module.js';

@Module({
  controllers: [CursoController],
  providers: [CursoService],
  imports: [AulaModule],
})
export class CursoModule {}
