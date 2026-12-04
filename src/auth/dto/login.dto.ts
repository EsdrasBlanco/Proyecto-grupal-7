
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: 'director@academia.edu',
    description: 'Correo de la cuenta',
  })
  @IsEmail()
  ecorreo: string;

  @ApiProperty({
    example: 'ClaveSegura123',
    minLength: 6,
    format: 'password',
  })
  @IsString()
  @MinLength(6)
  password: string;
}
