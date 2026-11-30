import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateDocenteDto } from './dto/create-docente.dto.js';
import { UpdateDocenteDto } from './dto/update.docente.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

const userSelect = {
  id: true,
  nombres: true,
  apellidos: true,
  ecorreo: true,
  telefono: true,
  rol: true,
  activo: true,
};

@Injectable()
export class DocenteService {
  constructor(private readonly prisma: PrismaService) {}

  private async validarUsuario(userId: number, docenteId?: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(`El usuario #${userId} no existe`);
    }
    const existente = await this.prisma.docente.findUnique({
      where: { userId },
    });
    if (existente && existente.id !== docenteId) {
      throw new ConflictException(
        `El usuario #${userId} ya está registrado como docente`,
      );
    }
  }

  async create(data: CreateDocenteDto) {
    const { role, ...docenteData } = data;
    await this.validarUsuario(docenteData.userId);

    return this.prisma.$transaction(async (tx) => {
      if (role) {
        await tx.user.update({
          where: { id: docenteData.userId },
          data: { rol: role },
        });
      }

      return tx.docente.create({
        data: docenteData,
        include: { user: { select: userSelect } },
      });
    });
  }

  findAll() {
    return this.prisma.docente.findMany({
      orderBy: { id: 'asc' },
      include: { user: { select: userSelect } },
    });
  }

  async findOne(id: number) {
    const docente = await this.prisma.docente.findUnique({
      where: { id },
      include: { user: { select: userSelect }, cursos: true },
    });
    if (!docente) {
      throw new NotFoundException(`El docente #${id} no existe`);
    }
    return docente;
  }

  async findByEmail(ecorreo: string) {
    return this.prisma.docente.findFirst({
      where: { user: { ecorreo } },
      include: { user: { select: userSelect } },
    });
  }

  async update(id: number, data: UpdateDocenteDto) {
    const docente = await this.findOne(id);
    const { role, ...docenteData } = data;
    const targetUserId = docenteData.userId ?? docente.userId;

    if (docenteData.userId !== undefined) {
      await this.validarUsuario(docenteData.userId, id);
    }

    return this.prisma.$transaction(async (tx) => {
      if (role) {
        await tx.user.update({
          where: { id: targetUserId },
          data: { rol: role },
        });
      }

      return tx.docente.update({
        where: { id },
        data: docenteData,
        include: { user: { select: userSelect } },
      });
    });
  }

  async asignarMateria(docenteId: number, materiaId: number) {
    await this.findOne(docenteId);

    const curso = await this.prisma.curso.findUnique({
      where: { id: materiaId },
    });
    if (!curso) {
      throw new NotFoundException(`El curso/materia #${materiaId} no existe`);
    }

    return this.prisma.curso.update({
      where: { id: materiaId },
      data: { docenteId },
      include: {
        docente: { include: { user: { select: userSelect } } },
        aula: true,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.docente.delete({ where: { id } });
  }

  async deleteGozu(id: number) {
    const docente = await this.findOne(id);
    if (docente.user.rol === 'DIRECTOR') {
      throw new ForbiddenException('No se puede eliminar un director');
    }
    return this.prisma.docente.delete({ where: { id } });
  }
}