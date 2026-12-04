import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDate,
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterEstudianteDto {
  @ApiProperty({ example: 'Lucía' })
  @IsString()
  @Transform(({ value }) => value?.trim())
  @MinLength(1)
  @MaxLength(100)
  nombres: string;

  @ApiProperty({ example: 'Pérez' })
  @IsString()
  @Transform(({ value }) => value?.trim())
  @MinLength(1)
  @MaxLength(100)
  apellidos: string;

  @ApiProperty({ example: 'lucia.perez@academia.edu', format: 'email' })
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

  @ApiPropertyOptional({ example: '5559876543' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  @MaxLength(20)
  telefono?: string;

  @ApiProperty({
    example: '87654321',
    description: 'Documento de identidad del estudiante',
  })
  @IsString()
  @Transform(({ value }) => value?.trim())
  @MinLength(1)
  @MaxLength(20)
  documentoIdentidad: string;

  @ApiPropertyOptional({
    example: '2005-08-15',
    description: 'Fecha de nacimiento opcional',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  fechaNacimiento?: Date;
}
