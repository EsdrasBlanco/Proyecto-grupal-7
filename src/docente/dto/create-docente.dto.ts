import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';
import { Role } from '../../../generated/prisma/enums.js';

export class CreateDocenteDto {
  @ApiProperty({ example: 'Matemáticas' })
  @IsString()
  @Transform(({ value }) => value?.trim())
  @IsNotEmpty()
  @MaxLength(100)
  especialidad: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  userId: number;

  @ApiPropertyOptional({ enum: Role, default: Role.DOCENTE })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
