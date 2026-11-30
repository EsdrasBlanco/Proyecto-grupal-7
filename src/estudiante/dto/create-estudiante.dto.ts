import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Role } from '../../../generated/prisma/enums.js';

export class CreateEstudianteDto {
  @ApiProperty({ example: '12345678' })
  @IsString()
  @Transform(({ value }) => value?.trim())
  @MinLength(1)
  @MaxLength(20)
  documentoIdentidad: string;

  @ApiPropertyOptional({ example: '2005-03-10' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  fechaNacimiento?: Date;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  userId: number;

  @ApiPropertyOptional({ enum: Role, default: Role.ESTUDIANTE })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
