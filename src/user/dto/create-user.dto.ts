import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDate,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';
import { Role } from '../../../generated/prisma/enums.js';

export class CreateUserDto {
  @ApiProperty({ example: 'Ana' })
  @IsString()
  @Transform(({ value }) => value?.trim())
  @MinLength(1)
  @MaxLength(100)
  nombres: string;

  @ApiProperty({ example: 'García' })
  @IsString()
  @Transform(({ value }) => value?.trim())
  @MinLength(1)
  @MaxLength(100)
  apellidos: string;

  @ApiProperty({ example: 'ana.garcia@academia.edu', format: 'email' })
  @IsEmail()
  @Transform(({ value }) => value?.trim().toLowerCase())
  @MaxLength(100)
  ecorreo: string;

  @ApiProperty({
    example: 'ClaveSegura123',
    minLength: 6,
    maxLength: 72,
    format: 'password',
  })
  @IsString()
  @MinLength(6)
  @MaxLength(72)
  password: string;

  @ApiPropertyOptional({ example: '5551234567' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  @MaxLength(20)
  telefono?: string;

  @ApiPropertyOptional({
    enum: Role,
    default: Role.ESTUDIANTE,
    description: 'Rol a asignar (crea automáticamente su perfil Estudiante o Docente)',
  })
  @IsOptional()
  @IsEnum(Role)
  rol?: Role;

  @ApiPropertyOptional({
    example: '12345678',
    description: 'Documento de identidad (para rol ESTUDIANTE; si se omite se genera uno automáticamente)',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  @MinLength(1)
  @MaxLength(20)
  documentoIdentidad?: string;

  @ApiPropertyOptional({
    example: '2005-03-10',
    description: 'Fecha de nacimiento opcional (para rol ESTUDIANTE)',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  fechaNacimiento?: Date;

  @ApiPropertyOptional({
    example: 'Matemáticas',
    description: 'Especialidad (para rol DOCENTE; si se omite usa "General")',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  @MinLength(1)
  @MaxLength(100)
  especialidad?: string;
}
