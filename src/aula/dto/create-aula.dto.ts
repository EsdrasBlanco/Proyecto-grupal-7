import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';

export class CreateAulaDto {
  @ApiProperty({
    example: 'Aula 101',
    description: 'Nombre único del aula dentro de la academia',
  })
  @IsString()
  @IsNotEmpty()
  nombreAula!: string;

  @ApiProperty({
    example: 30,
    description: 'Cantidad máxima de estudiantes que caben en el aula',
  })
  @IsInt()
  @IsPositive()
  capacidad!: number;

  @ApiPropertyOptional({
    example: 'Piso 1',
    nullable: true,
    description: 'Ubicación física del aula (opcional)',
  })
  @IsOptional()
  @IsString()
  ubicacion?: string;
}
