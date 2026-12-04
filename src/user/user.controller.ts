import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { UserService } from './user.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Usuarios')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @Roles('DIRECTOR', 'DOCENTE')
  @ApiOperation({ summary: 'Listar todos los usuarios (solo DIRECTOR y DOCENTE)' })
  findAll() {
    return this.userService.findAll();
  }

  @Post()
  @Roles('DIRECTOR')
  @ApiOperation({
    summary: 'Crear un usuario y generar automáticamente su perfil de Estudiante o Docente (solo DIRECTOR)',
  })
  create(@Body() dto: CreateUserDto) {
    return this.userService.create(dto);
  }

  @Get(':id')
  @Roles('DIRECTOR', 'DOCENTE', 'ESTUDIANTE')
  @ApiOperation({ summary: 'Obtener un usuario por ID (ESTUDIANTE solo puede ver su propio perfil)' })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: { id: number; rol: string },
  ) {
    return this.userService.findOne(id, currentUser);
  }

  @Patch(':id')
  @Roles('DIRECTOR')
  @ApiOperation({ summary: 'Actualizar datos de un usuario (solo DIRECTOR)' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ) {
    return this.userService.update(id, dto);
  }

  @Patch(':id/status')
  @Roles('DIRECTOR')
  @ApiOperation({ summary: 'Activar o desactivar un usuario (solo DIRECTOR)' })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.userService.updateStatus(id, dto);
  }
}
