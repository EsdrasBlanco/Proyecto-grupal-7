import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';

export class CreateCursoDto {
  @ApiProperty({
    example: 'Backend con Node.js y Prisma',
    description: 'Nombre del curso',
  })
  @IsString()
  @IsNotEmpty()
  nombreCurso!: string;

  @ApiPropertyOptional({
    example: 'APIs REST con TypeScript',
    nullable: true,
    description: 'Descripción del temario del curso (opcional)',
  })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiProperty({
    example: 48,
    description: 'Duración del curso en horas',
  })
  @IsInt()
  @IsPositive()
  duracionHoras!: number;

  @ApiProperty({
    example: 'Lun y Mié 18:00 - 21:00',
    description: 'Horario en el que se imparte el curso',
  })
  @IsString()
  @IsNotEmpty()
  horario!: string;

  @ApiProperty({
    example: 1,
    description: 'ID del docente titular asignado al curso',
  })
  @IsInt()
  @IsPositive()
  docenteId!: number;

  @ApiProperty({
    example: 1,
    description: 'ID del aula donde se imparte el curso',
  })
  @IsInt()
  @IsPositive()
  aulaId!: number;
}
