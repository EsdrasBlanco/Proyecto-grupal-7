import { Body, Controller, Post, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterEstudianteDto } from './dto/register-estudiante.dto.js';

@ApiTags('Autenticación')
@Controller('auth')
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({
    summary: 'Registro público de estudiantes con sus datos personales',
    description:
      'Crea automáticamente el Usuario (rol ESTUDIANTE) y su perfil de Estudiante listo para matricularse sin requerir aprobación del director.',
  })
  register(@Body() dto: RegisterEstudianteDto) {
    return this.authService.registerEstudiante(dto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Iniciar sesión y obtener token JWT' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
