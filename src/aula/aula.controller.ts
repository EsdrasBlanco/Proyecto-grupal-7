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
import { AulaService } from './aula.service.js';
import { CreateAulaDto } from './dto/create-aula.dto.js';
import { UpdateAulaDto } from './dto/update-aula.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

@ApiTags('Aulas')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token JWT ausente, inválido o expirado' })
@ApiForbiddenResponse({ description: 'El rol del usuario no tiene permisos para esta operación' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('aula')
export class AulaController {
  constructor(private readonly aulaService: AulaService) {}

  @Post()
  @Roles('DIRECTOR')
  @ApiOperation({
    summary: 'Crear un aula',
    description:
      'Solo un DIRECTOR puede crear aulas. El nombre debe ser único. Un ESTUDIANTE o DOCENTE recibe 403 Forbidden.',
  })
  create(@Body() createAulaDto: CreateAulaDto) {
    return this.aulaService.create(createAulaDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Listar aulas',
    description:
      'Disponible para cualquier usuario autenticado. Devuelve las aulas con sus cursos asignados.',
  })
  findAll() {
    return this.aulaService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener un aula por ID',
    description: 'Disponible para cualquier usuario autenticado.',
  })
  @ApiParam({ name: 'id', example: 1, description: 'ID del aula' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.aulaService.findOne(id);
  }

  @Patch(':id')
  @Roles('DIRECTOR')
  @ApiOperation({
    summary: 'Actualizar parcialmente un aula',
    description:
      'Solo un DIRECTOR. No se puede reducir la capacidad por debajo de las matrículas activas del aula.',
  })
  @ApiParam({ name: 'id', example: 1, description: 'ID del aula' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAulaDto: UpdateAulaDto,
  ) {
    return this.aulaService.update(id, updateAulaDto);
  }

  @Put(':id')
  @Roles('DIRECTOR')
  @ApiOperation({
    summary: 'Actualizar un aula',
    description:
      'Solo un DIRECTOR. No se puede reducir la capacidad por debajo de las matrículas activas del aula.',
  })
  @ApiParam({ name: 'id', example: 1, description: 'ID del aula' })
  put(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAulaDto: UpdateAulaDto,
  ) {
    return this.aulaService.update(id, updateAulaDto);
  }

  @Delete(':id')
  @Roles('DIRECTOR')
  @ApiOperation({
    summary: 'Eliminar un aula',
    description:
      'Solo un DIRECTOR. No se puede eliminar un aula que todavía tiene cursos asignados.',
  })
  @ApiParam({ name: 'id', example: 1, description: 'ID del aula' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.aulaService.remove(id);
  }
}
