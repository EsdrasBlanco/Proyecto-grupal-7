import {
  Injectable,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import { Role } from '../../generated/prisma/enums.js';
import { hash } from 'bcryptjs';

const userSelect = {
  id: true,
  nombres: true,
  apellidos: true,
  ecorreo: true,
  telefono: true,
  rol: true,
  activo: true,
  createdAt: true,
  estudiante: true,
  docente: true,
};

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  // Obtener todos los usuarios
  async findAll() {
    return this.prisma.user.findMany({
      orderBy: { id: 'asc' },
      select: userSelect,
    });
  }

  // Crear usuario y automáticamente su perfil de Estudiante o Docente según el rol
  async create(dto: CreateUserDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { ecorreo: dto.ecorreo },
    });

    if (existingUser) {
      throw new ConflictException('El correo ya está registrado');
    }

    const rol = dto.rol ?? Role.ESTUDIANTE;

    let documentoIdentidad = dto.documentoIdentidad;
    if (rol === Role.ESTUDIANTE) {
      if (documentoIdentidad) {
        const docExistente = await this.prisma.estudiante.findUnique({
          where: { documentoIdentidad },
        });
        if (docExistente) {
          throw new ConflictException('El documento de identidad ya está registrado');
        }
      } else {
        documentoIdentidad = `EST-${Date.now().toString().slice(-10)}${Math.floor(Math.random() * 90 + 10)}`;
      }
    }

    const hashedPassword = await hash(dto.password, 10);

    return this.prisma.user.create({
      data: {
        nombres: dto.nombres,
        apellidos: dto.apellidos,
        ecorreo: dto.ecorreo,
        password: hashedPassword,
        telefono: dto.telefono,
        rol,
        activo: true,
        ...(rol === Role.ESTUDIANTE && {
          estudiante: {
            create: {
              documentoIdentidad: documentoIdentidad!,
              fechaNacimiento: dto.fechaNacimiento,
            },
          },
        }),
        ...(rol === Role.DOCENTE && {
          docente: {
            create: {
              especialidad: dto.especialidad ?? 'General',
            },
          },
        }),
      },
      select: userSelect,
    });
  }

  // Obtener usuario por ID
  async findOne(id: number, currentUser?: { id: number; rol: string }) {
    if (currentUser?.rol === Role.ESTUDIANTE && currentUser.id !== id) {
      throw new ForbiddenException(
        'No tienes permisos para ver la información de otros usuarios',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: userSelect,
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return user;
  }

  // Buscar usuario por correo para autenticación
  async findByEmailForAuth(ecorreo: string) {
    return this.prisma.user.findUnique({
      where: { ecorreo },
      include: {
        estudiante: true,
        docente: true,
      },
    });
  }

  // Actualizar usuario
  async update(id: number, dto: UpdateUserDto) {
    await this.findOne(id);

    if (dto.ecorreo) {
      const existingUser = await this.prisma.user.findUnique({
        where: { ecorreo: dto.ecorreo },
      });

      if (existingUser && existingUser.id !== id) {
        throw new ConflictException('El correo ya está registrado');
      }
    }

    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: userSelect,
    });
  }

  // Cambiar estado del usuario
  async updateStatus(id: number, dto: UpdateUserStatusDto) {
    await this.findOne(id);

    return this.prisma.user.update({
      where: { id },
      data: { activo: dto.activo },
      select: userSelect,
    });
  }
}
