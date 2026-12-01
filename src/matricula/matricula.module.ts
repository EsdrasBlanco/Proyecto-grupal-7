import { Module } from '@nestjs/common';
import { MatriculaController } from './matricula.controller.js';
import { MatriculaService } from './matricula.service.js';
import { EstudianteModule } from '../estudiante/estudiante.module.js';
import { CursoModule } from '../curso/curso.module.js';

@Module({
  imports: [EstudianteModule, CursoModule],
  controllers: [MatriculaController],
  providers: [MatriculaService]
})
export class MatriculaModule {}
