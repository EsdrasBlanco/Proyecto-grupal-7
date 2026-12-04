# API Academia

API REST para centralizar la gestión académica de una academia: usuarios, estudiantes, docentes, cursos, aulas y matrículas.

Este README describe la implementación actual de **NestJS**. El proyecto comenzó como una API Express y después se migró; por eso la documentación anterior mencionaba rutas y herramientas que ya no corresponden al código actual.

**Tecnologías:** Node.js, NestJS, TypeScript, Prisma 7, PostgreSQL, JWT, Passport, `class-validator`, `class-transformer` y Swagger.

> Las rutas no llevan un prefijo global `/api`: por ejemplo, el login actual es `POST /auth/login`.

## Inicio rápido

1. Instala las dependencias:

   ```bash
   pnpm install
   ```

2. Crea un archivo `.env` en la raíz con la conexión a PostgreSQL y una clave JWT:

   ```env
   DATABASE_URL="postgresql://usuario:password@localhost:5432/academia?schema=public"
   JWT_SECRET="cambia-este-secreto"
   ```

   El tiempo de vida del token está configurado en el código a 8 horas. Actualmente no se lee una variable `JWT_EXPIRES_IN`.

3. Genera el cliente Prisma y aplica las migraciones:

   ```bash
   pnpm prisma:generate
   pnpm exec prisma migrate dev
   ```

4. Inicia la API:

   ```bash
   pnpm start:dev
   ```

- API: <http://localhost:3000>
- Swagger: <http://localhost:3000/api-docs>

### Datos de ejemplo

El proyecto configura `prisma/seed.ts` como script de datos iniciales. Puede ejecutarse con:

```bash
pnpm exec prisma db seed
```

**Precaución:** el seed vacía las tablas antes de cargarlas. Úsalo solo en una base de datos desechable o de desarrollo; no lo ejecutes en una base con información que quieras conservar.

## Cómo está organizado

```text
src/
├── main.ts                 # Arranque y configuración global de NestJS
├── app.module.ts           # Registra los módulos de la aplicación
├── auth/                   # Login, JWT, estrategia y guards de roles
├── user/                   # Cuentas de usuario
├── estudiante/             # Perfiles académicos de estudiantes
├── docente/                # Perfiles docentes
├── aula/                   # Aulas
├── curso/                  # Cursos
├── matricula/              # Inscripciones, calificaciones y reporte de aulas
├── common/                 # Interceptores de registro y formato de respuesta
└── prisma/                 # Conexión de la API y traducción de errores Prisma

prisma/
├── schema.prisma           # Modelos, relaciones y enums de la base de datos
├── migrations/             # Historial de cambios del esquema
└── seed.ts                 # Carga datos iniciales

generated/prisma/           # Cliente generado a partir del schema
```

La carpeta raíz `prisma/` contiene los planos y herramientas para preparar la base de datos. La carpeta `src/prisma/` contiene la conexión que usa la API mientras está funcionando. Prisma es el intermediario entre el código TypeScript y PostgreSQL; PostgreSQL es donde se almacenan los datos.

## Camino de una solicitud

El flujo general es:

```text
Cliente HTTP
  → NestJS localiza el controller y endpoint
  → guards, si esa ruta los tiene, revisan JWT y rol
  → interceptores envuelven la ejecución de la solicitud
  → pipes validan y transforman los datos
  → controller delega al service
  → service aplica reglas de negocio
  → PrismaService consulta PostgreSQL
  ← resultado vuelve al controller y atraviesa los interceptores
  ← respuesta HTTP al cliente
```

En `src/main.ts` se configuran el `ValidationPipe` global, el filtro de errores de Prisma y dos interceptores: uno registra la solicitud y otro da un formato común a las respuestas exitosas. Los interceptores comienzan antes de ejecutar el controller y observan o transforman el resultado al regresar. Las excepciones conocidas de Prisma se convierten en respuestas HTTP mediante `PrismaExceptionFilter`. No hay middleware personalizado registrado actualmente.

## Autenticación y alta de personas

- La única ruta del módulo de autenticación es `POST /auth/login`; no hay endpoints `/auth/register` ni `/auth/me` en la implementación actual.
- El login recibe `ecorreo` y `password`. Rechaza cuentas inexistentes, inactivas o con contraseña incorrecta, y devuelve un JWT con identificador, correo y rol. El token vence en 8 horas.
- `POST /users` crea una cuenta de usuario. Como el DTO no acepta un rol, la base de datos asigna `ESTUDIANTE` por defecto. Esta operación no crea la ficha académica de estudiante ni devuelve un JWT.
- La ficha académica se crea por separado con `POST /estudiante`, que requiere una cuenta existente y un usuario autenticado con rol `DIRECTOR`.
- El director de demostración y los datos de ejemplo se crean mediante el seed, no por un endpoint de registro.

Por tanto, una cuenta con rol `ESTUDIANTE` y un perfil `Estudiante` son registros distintos. Para matricularse se requiere el perfil académico.

## Rutas actuales y acceso

`Público` significa que el controller de esa ruta no exige JWT. Esta tabla describe los guards que están presentes hoy, no una política ideal.

| Método | Ruta | Acceso actual | Función |
|---|---|---|---|
| GET | `/` | Público | Ruta básica de saludo |
| POST | `/auth/login` | Público | Iniciar sesión y obtener JWT |
| GET | `/users` | Público | Listar cuentas |
| POST | `/users` | Público | Crear cuenta de usuario |
| GET | `/users/:id` | Público | Consultar una cuenta |
| PATCH | `/users/:id` | Público | Actualizar una cuenta |
| PATCH | `/users/:id/status` | Público | Activar o desactivar una cuenta |
| GET | `/aula`, `/aula/:id` | Público | Consultar aulas |
| POST | `/aula` | Público | Crear aula |
| PUT / PATCH / DELETE | `/aula/:id` | Público | Modificar o eliminar aula |
| GET | `/curso`, `/curso/:id` | Público | Consultar cursos |
| POST | `/curso` | Público | Crear curso |
| PUT / PATCH / DELETE | `/curso/:id` | Público | Modificar o eliminar curso |
| POST | `/estudiante` | DIRECTOR | Crear ficha académica |
| GET | `/estudiante`, `/estudiante/:id` | DOCENTE, DIRECTOR | Consultar estudiantes |
| PATCH / DELETE | `/estudiante/:id` | DIRECTOR | Modificar o eliminar ficha |
| DELETE | `/estudiante/hard/:id` | DIRECTOR | Eliminar el perfil académico (con restricción para directores) |
| POST | `/docente` | DIRECTOR | Crear perfil docente para una cuenta existente |
| GET | `/docente`, `/docente/:id` | DIRECTOR | Consultar docentes |
| PATCH / DELETE | `/docente/:id` | DIRECTOR | Modificar o eliminar perfil docente |
| POST | `/docente/asignar-materia` | DIRECTOR | Asignar un curso a un docente |
| DELETE | `/docente/hard/:id` | DIRECTOR | Eliminar el perfil docente (con restricción para directores) |
| GET | `/matricula` | JWT válido | Listar matrículas con filtros y paginación |
| GET | `/matricula/:id` | JWT válido | Consultar una matrícula |
| GET | `/matricula/reporte-aulas` | JWT válido | Reportar ocupación de aulas |
| POST | `/matricula` | ESTUDIANTE, DIRECTOR | Inscribir a un estudiante en un curso |
| PATCH | `/matricula/:id` | DOCENTE, DIRECTOR | Cambiar nota o estado |
| DELETE | `/matricula/:id` | DIRECTOR | Eliminar matrícula |

### Nota sobre permisos

En el código actual, las rutas de usuarios, aulas y cursos no tienen guards de autenticación o rol. En cambio, las rutas de docentes y estudiantes sí aplican restricciones, y todas las rutas de matrículas requieren JWT. Esto difiere de los permisos que describía el README anterior y debe tratarse como una diferencia pendiente de decisión, no como si toda la política de roles estuviera aplicada uniformemente.

## Reglas de negocio implementadas

- Una matrícula conecta un estudiante con un curso y guarda fecha, calificación final y estado.
- La base de datos impide repetir la misma pareja estudiante-curso.
- Al crear una matrícula se comprueba que existan el estudiante y el curso, y que no se exceda la capacidad del aula. Las matrículas `RETIRADO` no cuentan para ese límite.
- Si se actualiza una calificación sin enviar estado, el sistema marca `APROBADO` con nota igual o superior a 11 y `REPROBADO` con nota menor a 11. El DTO permite calificaciones de 0 a 20.
- Un curso tiene un docente y un aula; un docente puede impartir varios cursos.

## Comparación con el enunciado de la academia

| Necesidad | Estado actual |
|---|---|
| Centralizar los datos de estudiantes | Parcial: los datos personales están en `User` y el documento/fecha de nacimiento en `Estudiante`; se crean mediante operaciones separadas. |
| Permitir que un estudiante curse varios cursos | Sí: las matrículas permiten varios cursos por estudiante. No existe un periodo/año académico explícito y la pareja estudiante-curso solo puede registrarse una vez. |
| Guardar duración, horario y docente del curso | Sí: el curso tiene esos datos y referencia a un docente. |
| Conservar calificaciones | Parcial: se almacena una calificación final por matrícula; no hay registros separados para varias evaluaciones o notas parciales. |
| Organizar los cursos en aulas | Parcial: cada curso referencia un aula, pero no se comprueban choques de horario entre cursos. El horario es texto libre. |

Estas diferencias ayudan a separar lo que el sistema ya resuelve de lo que requeriría una decisión o desarrollo adicional.

## Modelo de datos

```mermaid
erDiagram
    USER ||--o| ESTUDIANTE : "puede tener perfil"
    USER ||--o| DOCENTE : "puede tener perfil"
    DOCENTE ||--o{ CURSO : imparte
    AULA ||--o{ CURSO : aloja
    ESTUDIANTE ||--o{ MATRICULA : realiza
    CURSO ||--o{ MATRICULA : recibe

    USER {
        int id PK
        string nombres
        string apellidos
        string ecorreo UK
        string password
        string telefono
        Role rol
        boolean activo
        datetime createdAt
    }
    ESTUDIANTE {
        int id PK
        string documentoIdentidad UK
        date fechaNacimiento
        int userId FK_UK
    }
    DOCENTE {
        int id PK
        string especialidad
        int userId FK_UK
    }
    AULA {
        int id PK
        string nombreAula UK
        int capacidad
        string ubicacion
    }
    CURSO {
        int id PK
        string nombreCurso
        string descripcion
        int duracionHoras
        string horario
        int docenteId FK
        int aulaId FK
    }
    MATRICULA {
        int id PK
        int estudianteId FK
        int cursoId FK
        datetime fechaInscripcion
        decimal calificacionFinal
        EstadoMatricula estado
    }
```
