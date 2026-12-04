import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Put,
  Param,
  Delete,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CursoService } from './curso.service.js';
import { CreateCursoDto } from './dto/create-curso.dto.js';
import { UpdateCursoDto } from './dto/update-curso.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

@ApiTags('Cursos')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token JWT ausente, inválido o expirado' })
@ApiForbiddenResponse({ description: 'El rol del usuario no tiene permisos para esta operación' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('curso')
export class CursoController {
  constructor(private readonly cursoService: CursoService) {}

  @Post()
  @Roles('DIRECTOR')
  @ApiOperation({
    summary: 'Crear un curso (solo DIRECTOR)',
    description: 'Asigna duración, horario, aula y docente responsable.',
  })
  create(@Body() createCursoDto: CreateCursoDto) {
    return this.cursoService.create(createCursoDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar todos los cursos',
    description: 'Disponible para cualquier usuario autenticado (ESTUDIANTE, DOCENTE, DIRECTOR).',
  })
  findAll() {
    return this.cursoService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener un curso por ID',
    description: 'Disponible para cualquier usuario autenticado.',
  })
  @ApiParam({ name: 'id', example: 1, description: 'ID del curso' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.cursoService.findOne(id);
  }

  @Patch(':id')
  @Roles('DIRECTOR')
  @ApiOperation({ summary: 'Actualizar parcialmente un curso (solo DIRECTOR)' })
  @ApiParam({ name: 'id', example: 1, description: 'ID del curso' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCursoDto: UpdateCursoDto,
  ) {
    return this.cursoService.update(id, updateCursoDto);
  }

  @Put(':id')
  @Roles('DIRECTOR')
  @ApiOperation({ summary: 'Actualizar un curso (solo DIRECTOR)' })
  @ApiParam({ name: 'id', example: 1, description: 'ID del curso' })
  put(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCursoDto: UpdateCursoDto,
  ) {
    return this.cursoService.update(id, updateCursoDto);
  }

  @Delete(':id')
  @Roles('DIRECTOR')
  @ApiOperation({
    summary: 'Eliminar un curso (solo DIRECTOR)',
    description: 'No se puede eliminar si tiene matrículas activas.',
  })
  @ApiParam({ name: 'id', example: 1, description: 'ID del curso' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.cursoService.remove(id);
  }
}
