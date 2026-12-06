# Beneficios de Lógica de Negocio, Seguridad y Valor — Módulo de Matrículas y Prisma (Sistema Academia)

Este documento resume cómo el módulo de **Matrículas** y la capa de datos con **Prisma ORM** traducen los requerimientos operativos de la Academia en controles automáticos, seguridad por roles y trazabilidad.

---

## 1. Prevención de Errores de Lógica en la Inscripción (`POST /matricula`)

1. **Auto-identificación segura y bloqueo de suplantación:**
   - Al iniciar sesión como `ESTUDIANTE`, el sistema extrae el `userId` directamente del token JWT (`req.user`).
   - El alumno no necesita conocer ni digitar su `estudianteId`; si aún no cuenta con perfil académico en la tabla `estudiantes`, el servicio lo genera automáticamente.
   - Si un estudiante intenta enviar el `estudianteId` de otro compañero en el cuerpo de la petición, el sistema responde `403 Forbidden`.
2. **Prevención de matrícula duplicada:**
   - Mediante la restricción compuesta `@@unique([estudianteId, cursoId])` en PostgreSQL y `PrismaExceptionFilter`, se bloquea cualquier intento de inscribir al mismo estudiante dos veces en el mismo curso (`409 Conflict`).
3. **Control de cruce de horarios:**
   - Antes de registrar la inscripción, el servicio verifica que el estudiante no tenga otra matrícula activa (`estado: 'INSCRITO'`) en un curso con el mismo horario (`409 Conflict`).
4. **Respeto estricto al aforo físico del aula:**
   - Calcula en tiempo real los estudiantes activos del curso (excluyendo `RETIRADO` para liberar vacantes) y compara contra `curso.aula.capacidad`. Si el aula está llena, detiene el registro con `400 Bad Request`.

---

## 2. Seguridad, Privacidad y Valor en Consultas, Notas y Reportes

1. **Privacidad de registros académicos y consulta segura por Aula (`GET /matricula` y `GET /matricula/:id`):**
   - **Consulta propia (`GET /matricula` sin `aulaId`):** Un `ESTUDIANTE` autenticado únicamente visualiza sus propias matrículas y calificaciones. El filtro se aplica directamente en la consulta SQL de Prisma manteniendo intacta la paginación (`meta`).
   - **Consulta de compañeros por Aula (`GET /matricula?aulaId=1&limit=30`):** Un `ESTUDIANTE` puede listar a los compañeros inscritos en los cursos de un aula específica recibiendo **únicamente datos básicos** (`id`, `nombreCompleto` y `curso`), protegiendo correos electrónicos (`ecorreo`), DNI y calificaciones.
   - **Vista completa para Docentes y Dirección (`GET /matricula?cursoId=1&limit=20`):** `DOCENTE` y `DIRECTOR` mantienen acceso íntegro a los datos académicos completos.
   - **Detalle por ID (`GET /matricula/:id`):** Si un estudiante intenta consultar el detalle de la matrícula de otro compañero, recibe `403 Forbidden`.
2. **Integridad en la calificación docente (`PUT /matricula/:id` y `PATCH /matricula/:id`):**
   - Solo usuarios con rol `DOCENTE` o `DIRECTOR` pueden modificar calificaciones.
   - Si el usuario es `DOCENTE`, el sistema valida que sea el **docente titular** del curso (`matricula.curso.docente.userId === currentUserId`).
   - Al ingresar `calificacionFinal`, el sistema asigna automáticamente el estado `APROBADO` (≥ 11) o `REPROBADO` (< 11).
3. **Auditoría en tiempo real (`AuditoriaMatriculaInterceptor`):**
   - Cada operación sobre `/matricula` registra en consola el usuario (`ecorreo` y `rol`), acción ejecutada, ID afectado y tiempo de respuesta en milisegundos.
4. **Dashboard de ocupación de aulas (`GET /matricula/reporte-aulas`):**
   - Consolida en una sola consulta la capacidad máxima, alumnos inscritos, cupos disponibles y estado de ocupación (`DISPONIBLE`, `CASI LLENO`, `LLENO`) por aula y a nivel global de la academia.

---

## 3. Batería de Pruebas en Swagger (`http://localhost:3000/api/docs`)

### Prueba A: Flujo del Estudiante (Auto-inscripción, Cruce de Horario y Privacidad)
1. **Login Estudiante (`POST /auth/login`):**
   Iniciar sesión con un usuario `ESTUDIANTE` del `seed.ts` (contraseña `pas123`), copiar `access_token` y pegarlo en el botón **Authorize**.
2. **Inscripción exitosa (`POST /matricula`):**
   ```json
   {
     "cursoId": 4
   }
   ```
   - **Resultado esperado:** `201 Created` (vincula automáticamente al estudiante autenticado con estado `INSCRITO`).
3. **Bloqueo de suplantación (`POST /matricula`):**
   ```json
   {
     "estudianteId": 1,
     "cursoId": 4
   }
   ```
   - **Resultado esperado:** `403 Forbidden` (*"Solo puedes matricularte a ti mismo"*).
4. **Bloqueo de cruce de horario (`POST /matricula`):**
   ```json
   {
     "cursoId": 8
   }
   ```
   - **Resultado esperado:** `409 Conflict` (tanto el curso 4 como el curso 8 comparten el horario `Vie 18:00 - 22:00`).
5. **Privacidad en listado propio (`GET /matricula`):**
   - **Resultado esperado:** `200 OK` mostrando únicamente los cursos y notas del estudiante autenticado.
6. **Consulta de compañeros por Aula sin exponer datos sensibles (`GET /matricula?aulaId=1&limit=30`):**
   - **Resultado esperado:** `200 OK` devolviendo únicamente `id`, `nombreCompleto` y `curso` de los alumnos inscritos en el Aula 101 (sin `ecorreo`, `dni` ni `calificacionFinal`).
7. **Bloqueo de acceso a matrícula ajena (`GET /matricula/1` si pertenece a otro alumno):**
   - **Resultado esperado:** `403 Forbidden`.

### Prueba B: Flujo del Docente (Calificación solo de su curso y listado completo)
1. **Login Docente (`POST /auth/login`):**
   ```json
   {
     "ecorreo": "laura@academia.edu",
     "password": "pas123"
   }
   ```
   *(Actualizar token en **Authorize**)*.
2. **Listar alumnos completos de su curso (`GET /matricula?cursoId=1&limit=20`):**
   - **Resultado esperado:** `200 OK` con ficha completa (DNI, correo, nota y estado).
3. **Calificar estudiante de su curso (`PUT /matricula/2`):**
   ```json
   {
     "calificacionFinal": 18.0
   }
   ```
   - **Resultado esperado:** `200 OK` y cambio automático de `estado` a `"APROBADO"`.
4. **Intentar calificar un curso de otro docente (`PUT /matricula/20`):**
   - **Resultado esperado:** `403 Forbidden` (*"No tienes permiso para calificar estudiantes de un curso asignado a otro docente"*).

### Prueba C: Flujo del Director (Reporte de Aulas y Auditoría)
1. **Login Director (`POST /auth/login`):**
   ```json
   {
     "ecorreo": "director@academia.edu",
     "password": "pas123"
   }
   ```
2. **Consultar ocupación (`GET /matricula/reporte-aulas`):**
   - **Resultado esperado:** `200 OK` con resumen general y porcentaje de ocupación por aula.
3. **Verificar consola del servidor:** Mostrar los logs generados por `[AuditoriaMatricula]`.