// src/matricula/matricula.service.ts

// src/matricula/matricula.service.ts
import { BadRequestException,  ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EstudianteService } from '../estudiante/estudiante.service.js';
import { CursoService } from '../curso/curso.service.js';
import { EstadoMatricula, Prisma } from '../../generated/prisma/client.js';

@Injectable()
export class MatriculaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly estudianteService: EstudianteService,
    private readonly cursoService: CursoService,
  ) {}


  async findAll(
    params: {
      page?: number;
      limit?: number;
      estado?: string;
      cursoId?: number;
      aulaId?: number;
      buscar?: string;
    },
    usuarioActual?: { id?: number; userId?: number; rol: string },
  ) {
    const page = params.page && params.page > 0 ? params.page : 1;
    const limit = params.limit && params.limit > 0 ? params.limit : 3;
    const skip = (page - 1) * limit;

    if (params.estado && !Object.values(EstadoMatricula).includes(params.estado as EstadoMatricula)) {
      throw new BadRequestException(
        `Estado inválido. Valores permitidos: ${Object.values(EstadoMatricula).join(', ')}`,
      );
    }


    if (params.aulaId) {
      const aulaExiste = await this.prisma.aula.findUnique({
        where: { id: params.aulaId },
        select: { id: true },
      });
      if (!aulaExiste) {
        throw new NotFoundException(`El aula con ID ${params.aulaId} no existe`);
      }
    }

    if (params.cursoId) {
      const cursoExiste = await this.prisma.curso.findUnique({
        where: { id: params.cursoId },
        select: { id: true },
      });
      if (!cursoExiste) {
        throw new NotFoundException(`El curso con ID ${params.cursoId} no existe`);
      }
    }



    const currentUserId = usuarioActual?.id ?? usuarioActual?.userId;
    const esEstudiante = usuarioActual?.rol === 'ESTUDIANTE';
    const consultaAulaComoEstudiante = esEstudiante && Boolean(params.aulaId);

    const where: Prisma.MatriculaWhereInput = {
      // Si es estudiante y NO consulta por aulaId, solo ve sus propias matrículas
      ...(esEstudiante &&
        !params.aulaId &&
        currentUserId && {
          estudiante: { userId: currentUserId },
        }),
      // Si es estudiante consultando un aula, solo mostramos alumnos activos (no retirados)
      ...(consultaAulaComoEstudiante && { estado: { not: 'RETIRADO' } }),
      ...(!consultaAulaComoEstudiante && params.estado && { estado: params.estado as EstadoMatricula }),
      ...(params.cursoId && { cursoId: params.cursoId }),
      ...(params.aulaId && { curso: { aulaId: params.aulaId } }),
      ...(params.buscar && {
        estudiante: {
          ...(esEstudiante &&
            !params.aulaId &&
            currentUserId && {
              userId: currentUserId,
            }),
          OR: [
            ...(!esEstudiante
              ? [{ documentoIdentidad: { contains: params.buscar, mode: 'insensitive' as const } }]
              : []),
            { user: { nombres: { contains: params.buscar, mode: 'insensitive' } } },
            { user: { apellidos: { contains: params.buscar, mode: 'insensitive' } } },
          ],
        },
      }),
    };

    const [totalRegistros, registros, cursoFiltrado] = await Promise.all([
      this.prisma.matricula.count({ where }),
      this.prisma.matricula.findMany({
        where,
        skip,
        take: limit,
        include: {
          estudiante: {
            include: {
              user: {
                select: { nombres: true, apellidos: true, ecorreo: true },
              },
            },
          },
          ...(!params.cursoId && {
            curso: { select: { nombreCurso: true, horario: true } },
          }),
        },
        orderBy: { id: 'asc' },
      }),
      params.cursoId
        ? this.prisma.curso.findUnique({
            where: { id: params.cursoId },
            select: { id: true, nombreCurso: true, horario: true },
          })
        : Promise.resolve(null),
    ]);

    const totalPaginas = Math.ceil(totalRegistros / limit);

    // Si es un ESTUDIANTE consultando por aulaId, agrupamos por curso como cabecera
    if (consultaAulaComoEstudiante) {
      const cursosMap = new Map<
        number,
        {
          cursoId: number;
          nombreCurso: string;
          horario: string;
          totalAlumnos: number;
          estudiantes: { id: number; nombreCompleto: string }[];
        }
      >();

      for (const item of registros) {
        const nombreCurso =
          cursoFiltrado?.nombreCurso ?? (item as any).curso?.nombreCurso ?? 'Sin curso';
        const horario = cursoFiltrado?.horario ?? (item as any).curso?.horario ?? '';

        if (!cursosMap.has(item.cursoId)) {
          cursosMap.set(item.cursoId, {
            cursoId: item.cursoId,
            nombreCurso,
            horario,
            totalAlumnos: 0,
            estudiantes: [],
          });
        }

        const grupo = cursosMap.get(item.cursoId)!;
        grupo.estudiantes.push({
          id: item.estudianteId,
          nombreCompleto: `${item.estudiante.user.nombres} ${item.estudiante.user.apellidos}`,
        });
        grupo.totalAlumnos = grupo.estudiantes.length;
      }

      return {
        meta: {
          totalRegistros,
          paginaActual: page,
          registrosPorPagina: limit,
          totalPaginas,
          tieneSiguiente: page < totalPaginas,
          tieneAnterior: page > 1,
          filtrosAplicados: {
            estado: null,
            cursoId: params.cursoId ?? null,
            aulaId: params.aulaId ?? null,
            buscar: params.buscar ?? null,
          },
        },
        data: Array.from(cursosMap.values()),
      };
    }

    // Comportamiento original intacto para DIRECTOR, DOCENTE y consulta propia del ESTUDIANTE
    return {
      meta: {
        totalRegistros,
        paginaActual: page,
        registrosPorPagina: limit,
        totalPaginas,
        tieneSiguiente: page < totalPaginas,
        tieneAnterior: page > 1,
        filtrosAplicados: {
          estado: params.estado ?? null,
          cursoId: params.cursoId ?? null,
          aulaId: params.aulaId ?? null,
          buscar: params.buscar ?? null,
        },
      },
      ...(cursoFiltrado && { curso: cursoFiltrado }),
      data: registros.map((item) => ({
        id: item.id,
        estudianteId: item.estudianteId,
        ...(!params.cursoId && { curso: (item as any).curso?.nombreCurso }),
        fechaInscripcion: item.fechaInscripcion,
        calificacionFinal: item.calificacionFinal,
        estado: item.estado,
        estudiante: {
          dni: item.estudiante.documentoIdentidad,
          nombreCompleto: `${item.estudiante.user.nombres} ${item.estudiante.user.apellidos}`,
          ecorreo: item.estudiante.user.ecorreo,
        },
      })),
    };
  }



 async findOne(id: number, usuarioActual?: { id?: number; userId?: number; rol: string }) {
   const matricula = await this.prisma.matricula.findUnique({
     where: { id },
     include: {
       estudiante: { include: { user: { select: { nombres: true, apellidos: true } } } },
       curso: { include: { aula: true } },
     },
   });
   if (!matricula) throw new NotFoundException(`Matrícula con ID ${id} no encontrada`);

   const currentUserId = usuarioActual?.id ?? usuarioActual?.userId;
   if (usuarioActual?.rol === 'ESTUDIANTE' && currentUserId && matricula.estudiante.userId !== currentUserId) {
     throw new ForbiddenException('No tienes permiso para ver la matrícula de otro estudiante');
   }

  return matricula;
}

  
  async create(
    data: { estudianteId?: number; cursoId: number },
    usuarioActual?: { id?: number; userId?: number; rol: string },
  ) {
    let targetEstudianteId = data.estudianteId;
    const currentUserId = usuarioActual?.id ?? usuarioActual?.userId;

    if (usuarioActual?.rol === 'ESTUDIANTE') {
      if (!currentUserId) {
        throw new ForbiddenException('Usuario no identificado');
      }
      let estudiantePropio = await this.prisma.estudiante.findUnique({
        where: { userId: currentUserId },
      });
      if (!estudiantePropio) {
        estudiantePropio = await this.prisma.estudiante.create({
          data: {
            userId: currentUserId,
            documentoIdentidad: `EST-${currentUserId}-${Date.now().toString().slice(-6)}`,
          },
        });
      }
      if (targetEstudianteId !== undefined && targetEstudianteId !== estudiantePropio.id) {
        throw new ForbiddenException('Solo puedes matricularte a ti mismo');
      }
      targetEstudianteId = estudiantePropio.id;
    } else {
      if (!targetEstudianteId) {
        throw new BadRequestException('Debes indicar el estudianteId');
      }
      await this.estudianteService.findOne(targetEstudianteId);
    }

    // 2. Validar que el curso exista mediante CursoService (ya incluye aula: true)
    const curso = await this.cursoService.findOne(data.cursoId);
    if (!curso) {
      throw new NotFoundException(`El curso con ID ${data.cursoId} no existe`);
    }


        // 3. Validar que el estudiante no tenga cruce de horario con otro curso activo
    const cruceHorario = await this.prisma.matricula.findFirst({
      where: {
        estudianteId: targetEstudianteId,
        estado: 'INSCRITO',
        curso: {
          horario: {
            equals: curso.horario.trim(),
            mode: 'insensitive',
          },
        },
      },
      include: {
        curso: { select: { nombreCurso: true, horario: true } },
      },
    });

    if (cruceHorario) {
      throw new ConflictException(
        `El estudiante ya está inscrito en el curso "${cruceHorario.curso.nombreCurso}" en el mismo horario (${cruceHorario.curso.horario})`,
      );
    }


    // 4. Verificar que no se supere la capacidad del aula con alumnos activos
    const inscritosActivos = await this.prisma.matricula.count({
      where: {
        cursoId: data.cursoId,
        estado: { not: 'RETIRADO' },
      },
    });

    if (inscritosActivos >= curso.aula.capacidad) {
      throw new BadRequestException(
        `El aula ${curso.aula.nombreAula} alcanzó su capacidad máxima (${curso.aula.capacidad} alumnos)`,
      );
    }

    // 5. Crear matrícula directamente como INSCRITO
    return this.prisma.matricula.create({
      data: {
        estudianteId: targetEstudianteId,
        cursoId: data.cursoId,
      },
      include: {
        estudiante: { include: { user: { select: { nombres: true, apellidos: true } } } },
        curso: { include: { aula: true } },
      },
    });
  }

  async update(
    id: number,
    data: { calificacionFinal?: number; estado?: EstadoMatricula },
    usuarioActual?: { id?: number; userId?: number; rol: string },
  ) {
    // 1. Buscar la matrícula incluyendo el curso y el docente asignado
    const matricula = await this.prisma.matricula.findUnique({
      where: { id },
      include: {
        curso: {
          include: { docente: true },
        },
      },
    });

    if (!matricula) {
      throw new NotFoundException(`Matrícula con ID ${id} no encontrada`);
    }

    // 2. Si es DOCENTE, verificar que sea el docente titular de ese curso
    if (usuarioActual?.rol === 'DOCENTE') {
      const currentUserId = usuarioActual.id ?? usuarioActual.userId;
      if (matricula.curso.docente.userId !== currentUserId) {
        throw new ForbiddenException(
          'No tienes permiso para calificar estudiantes de un curso asignado a otro docente',
        );
      }
    }

    // 3. Regla automática de aprobación/reprobación si se envía calificación
    let estadoFinal = data.estado;
    if (data.calificacionFinal !== undefined && !data.estado) {
      estadoFinal = data.calificacionFinal >= 11 ? 'APROBADO' : 'REPROBADO';
    }

    return this.prisma.matricula.update({
      where: { id },
      data: {
        calificacionFinal: data.calificacionFinal,
        estado: estadoFinal,
      },
      include: {
        estudiante: { include: { user: { select: { nombres: true, apellidos: true } } } },
        curso: true,
      },
    });
  }
  


  // ENDPOINT EXTRA: Dashboard de ocupación de aulas
async getReporteAulas() {
  const aulas = await this.prisma.aula.findMany({
    include: {
      cursos: {
        include: {
          _count: {
            select: {
              // Contamos alumnos activos (excluyendo RETIRADO)
              matriculas: {
                where: { estado: { not: 'RETIRADO' } },
              },
            },
          },
        },
      },
    },
    orderBy: { id: 'asc' },
  });


    const resumenAulas = aulas.map((aula) => {
    const totalInscritos = aula.cursos.reduce(
      (acumulado, curso) => acumulado + curso._count.matriculas,
      0,
    );
    const porcentajeNumerico = Number(((totalInscritos / aula.capacidad) * 100).toFixed(1));
    const cuposDisponibles = aula.capacidad - totalInscritos;

    let estadoOcupacion = 'DISPONIBLE';
    if (porcentajeNumerico >= 100) estadoOcupacion = 'LLENO';
    else if (porcentajeNumerico >= 75) estadoOcupacion = 'CASI LLENO';

    return {
      aulaId: aula.id,
      nombreAula: aula.nombreAula,
      ubicacion: aula.ubicacion,
      capacidadMaxima: aula.capacidad,
      totalInscritos,
      cuposDisponibles,
      porcentajeOcupacion: `${porcentajeNumerico}%`,
      estadoOcupacion,
      cursos: aula.cursos.map((c) => ({
        cursoId: c.id,
        nombreCurso: c.nombreCurso,
        horario: c.horario,
        inscritos: c._count.matriculas,
      })),
    };
  });

  // Totales generales de toda la academia
  const capacidadTotalAcademia = resumenAulas.reduce((sum, a) => sum + a.capacidadMaxima, 0);
  const inscritosTotalesAcademia = resumenAulas.reduce((sum, a) => sum + a.totalInscritos, 0);

  return {
    resumenGeneral: {
      totalAulas: resumenAulas.length,
      capacidadTotalAcademia,
      inscritosTotalesAcademia,
      ocupacionGlobal: `${((inscritosTotalesAcademia / capacidadTotalAcademia) * 100).toFixed(1)}%`,
    },
    aulas: resumenAulas,
  };
 }

 async remove(id: number) {
    const matricula = await this.prisma.matricula.findUnique({ where: { id } });
    if (!matricula) {
      throw new NotFoundException(`Matrícula con ID ${id} no encontrada`);
    }

    return this.prisma.matricula.delete({
      where: { id },
    });
  }
  
}