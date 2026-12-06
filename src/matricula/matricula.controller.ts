// src/matricula/matricula.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { MatriculaService } from './matricula.service.js';
import { CreateMatriculaDto } from './dto/create-matricula.dto.js';
import { UpdateMatriculaDto } from './dto/update-matricula.dto.js';
import { EstadoMatricula } from '../../generated/prisma/client.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { AuditoriaMatriculaInterceptor } from './interceptors/auditoria-matricula.interceptor.js';

@ApiTags('Matrículas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(AuditoriaMatriculaInterceptor)
@Controller('matricula')
export class MatriculaController {
  constructor(private readonly matriculaService: MatriculaService) {}

  @Get()
  @ApiOperation({ summary: 'Listar matrículas con paginación y filtros' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 3 })
  @ApiQuery({ name: 'estado', required: false, enum: EstadoMatricula })
  @ApiQuery({ name: 'aulaId', required: false, example: 1 })
  @ApiQuery({ name: 'cursoId', required: false, example: 1 })
  @ApiQuery({ name: 'buscar', required: false })
  findAll(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('estado') estado?: string,
    @Query('cursoId') cursoId?: string,
    @Query('aulaId') aulaId?: string,
    @Query('buscar') buscar?: string,
  ) {
    return this.matriculaService.findAll(
      {
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 3,
        estado: estado?.toUpperCase(),
        cursoId: cursoId ? Number(cursoId) : undefined,
        aulaId: aulaId ? Number(aulaId) : undefined,        
        buscar: buscar?.trim(),
      },
      req.user,
    );
  }

  @Get('reporte-aulas')
  @ApiOperation({ summary: 'Obtener reporte de ocupación de aulas por curso' })
  getReporteAulas() {
    return this.matriculaService.getReporteAulas();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de una matrícula por ID' })
  @ApiParam({ name: 'id', example: 1 })
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.matriculaService.findOne(id, req.user);
  }


  @Post()
  @Roles('ESTUDIANTE', 'DIRECTOR')
  @ApiOperation({ summary: 'Registrar una nueva matrícula' })
  create(@Body() body: CreateMatriculaDto, @Req() req: any) {
    return this.matriculaService.create(body, req.user);
  }


  @Patch(':id')
  @Roles('DOCENTE', 'DIRECTOR')
  @ApiOperation({ summary: 'Actualizar parcialmente calificación o estado de una matrícula' })
  @ApiParam({ name: 'id', example: 1, description: 'ID de la matrícula' })
  patchUpdate(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMatriculaDto,
    @Req() req: any,
  ) {
    return this.matriculaService.update(id, body, req.user);
  }

  @Put(':id')
  @Roles('DOCENTE', 'DIRECTOR')
  @ApiOperation({ summary: 'Actualizar calificación o estado de una matrícula' })
  @ApiParam({ name: 'id', example: 1, description: 'ID de la matrícula' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMatriculaDto,
    @Req() req: any,
  ) {
    return this.matriculaService.update(id, body, req.user);
  }

  @Delete(':id')
  @Roles('DIRECTOR')
  @ApiOperation({ summary: 'Eliminar una matrícula por ID' })
  @ApiParam({ name: 'id', example: 1 })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.matriculaService.remove(id);
  }
}
