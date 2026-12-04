import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsPositive } from 'class-validator';

export class CreateMatriculaDto {
  @ApiPropertyOptional({
    example: 1,
    description:
      'ID del estudiante a matricular (opcional si inicia sesión como ESTUDIANTE: se toma automáticamente de su cuenta)',
  })
  @IsOptional()
  @IsInt({ message: 'El estudianteId debe ser un número entero' })
  @IsPositive()
  estudianteId?: number;

  @ApiProperty({ example: 1, description: 'ID del curso en el que se matricula' })
  @IsInt({ message: 'El cursoId debe ser un número entero' })
  @IsPositive()
  cursoId: number;
}
