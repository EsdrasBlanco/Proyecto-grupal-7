import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCursoDto } from './dto/create-curso.dto.js';
import { UpdateCursoDto } from './dto/update-curso.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AulaService } from '../aula/aula.service.js';

@Injectable()
export class CursoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aulaService: AulaService,
  ) {}

  async create(data: CreateCursoDto) {
    // Regla de negocio: el docente debe existir y su usuario tener rol DOCENTE.
    const docente = await this.prisma.docente.findUnique({
      where: { id: data.docenteId },
      include: { user: true },
    });
    if (!docente || docente.user.rol !== 'DOCENTE') {
      throw new NotFoundException('El docente no existe o no tiene rol DOCENTE');
    }

    // El aula debe existir (findOne lanza NotFoundException si no).
    await this.aulaService.findOne(data.aulaId);

    return this.prisma.curso.create({ data });
  }

  findAll() {
    return this.prisma.curso.findMany({
      orderBy: { id: 'asc' },
      include: {
        docente: {
          include: {
            user: {
              select: {
                nombres: true,
                apellidos: true,
                ecorreo: true,
              },
            },
          },
        },
        aula: true,
      },
    });
  }

  async findOne(id: number) {
    const curso = await this.prisma.curso.findUnique({
      where: { id },
      include: {
        docente: {
          include: {
            user: {
              select: {
                nombres: true,
                apellidos: true,
                ecorreo: true,
              },
            },
          },
        },
        aula: true,
      },
    });
    if (!curso) {
      throw new NotFoundException(`El curso con id ${id} no existe`);
    }
    return curso;
  }

  async update(id: number, data: UpdateCursoDto) {
    const curso = await this.findOne(id);

    if (data.docenteId !== undefined && data.docenteId !== curso.docenteId) {
      const docente = await this.prisma.docente.findUnique({
        where: { id: data.docenteId },
        include: { user: true },
      });
      if (!docente || docente.user.rol !== 'DOCENTE') {
        throw new NotFoundException(
          'El docente no existe o no tiene rol DOCENTE',
        );
      }
    }

    // Regla de negocio: al cambiar de aula, debe haber cupo para los inscritos activos.
    if (data.aulaId !== undefined && data.aulaId !== curso.aulaId) {
      const aula = await this.aulaService.findOne(data.aulaId);
      const inscritos = await this.prisma.matricula.count({
        where: {
          cursoId: id,
          estado: { not: 'RETIRADO' },
        },
      });
      if (inscritos > aula.capacidad) {
        throw new BadRequestException(
          `El aula ${aula.nombreAula} no tiene capacidad para los ${inscritos} estudiantes inscritos`,
        );
      }
    }

    return this.prisma.curso.update({
      where: { id },
      data,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    // Regla de negocio: no se elimina un curso con matrículas activas.
    const inscritos = await this.prisma.matricula.count({
      where: {
        cursoId: id,
        estado: { not: 'RETIRADO' },
      },
    });
    if (inscritos > 0) {
      throw new BadRequestException(
        `No se puede eliminar el curso: tiene ${inscritos} matrícula(s) activa(s)`,
      );
    }

    return this.prisma.curso.delete({
      where: { id },
    });
  }
}
