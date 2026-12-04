import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateUserStatusDto {
  @ApiProperty({ example: false, description: 'Nuevo estado de la cuenta' })
  @IsBoolean()
  activo: boolean;
}
