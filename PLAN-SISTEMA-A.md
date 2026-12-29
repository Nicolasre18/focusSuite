# FocusSuite · Sistema A · Plan de desarrollo

**Objetivo.** Crear y organizar tareas por proyecto en un tablero Kanban privado. Desde una tarea, la persona podrá pulsar **Enfocar** para abrir el temporizador de B y confirmar el inicio con **Empezar**.

**Ubicación.** La raíz del Sistema A será `D:\projects\focusSuite`. El temporizador B se mantiene en `D:\projects\timerFocus`. La App C es el servicio que conecta con Azure Key Vault.

El plan sigue los sprints 2 a 5 de la presentación. El sprint 1 corresponde a B. Las fases son entregas verificables y pueden compartir sprint. El objetivo inicial es tener un tablero utilizable al terminar la fase 3.

| Fase | Sprint | Historias | Resultado demostrable |
| --- | --- | --- | --- |
| 1. Alcance y base técnica | 2 | HU4 | A arranca y se despliega de forma independiente |
| 2. Identidad y acceso | 2 | HU2, HU3 | Una sesión de Keycloak permite entrar a A y B |
| 3. Proyectos y Kanban | 2 | HU4 | Cada cuenta gestiona sus tareas y conserva los cambios |
| 4. Roles, OTP y federación | 3 | HU5, HU6, HU7 | Una cuenta de OpenLDAP accede con segundo factor y permisos comprobados |
| 5. Enfocar desde una tarea | 4 | HU8, con HU9 en B | A entrega una solicitud cifrada y el usuario inicia el bloque en B |
| 6. Calidad y entrega | 5 | HU10 | Despliegue validado, informe de hallazgos y demo reproducible |

## 1. Acordar el alcance y preparar la aplicación

- Documentar en OpenSpec el alcance, los escenarios de aceptación y las tareas. Revisar los puntos propuestos del Kanban antes de implementar.
- Proponer Next.js con App Router, React, TypeScript y Tailwind, siguiendo la organización de B. Separar las reglas de tareas, la interfaz y las operaciones del servidor.
- Preparar el repositorio de A, su despliegue en Vercel y su propio proyecto Supabase. Mantener separados los servidores de aplicación, bases, accesos, secretos y cookies de A y B.
- Definir variables de entorno de ejemplo sin secretos y preparar lint, tipos, pruebas unitarias y compilación.
- Coordinar desde esta fase el registro del cliente de A en Keycloak y el contrato de envoltura de claves con C. Esto permite desarrollar el tablero mientras se prepara la infraestructura.

**Criterio de salida.** A se ejecuta en local y en un entorno de prueba independiente. La configuración de A no contiene claves de Supabase de B ni credenciales de Azure.

## 2. Iniciar sesión con Keycloak y comprobar el SSO

- Integrar Supabase Auth de A con un cliente OIDC propio en el mismo realm de Keycloak que B. Usar el flujo de código con PKCE y configurar los retornos de desarrollo y despliegue.
- Ofrecer únicamente «Entrar con Keycloak». Desactivar el acceso y registro por contraseña en Supabase y proteger páginas y operaciones del servidor.
- Probar el retorno de autenticación, la sesión caducada, la denegación de acceso y el cierre local. Documentar la diferencia entre cerrar la sesión de A y cerrar la del realm.

**Criterio de salida.** En un navegador limpio, entrar en A y después en B sin volver a introducir credenciales. Comprobar que una visita anónima no permite acceder al tablero. Repetir la prueba con OTP en la fase 4.

## 3. Entregar el Kanban de proyectos y tareas

**Alcance propuesto para la primera versión.** Proyectos personales con un tablero por proyecto y tres columnas fijas, «Pendiente», «En curso» y «Hecha». Cada tarea tendría título obligatorio de hasta 200 caracteres, descripción opcional y estado. Confirmar este alcance en la fase 1. Dejar colaboración, columnas personalizadas y automatizaciones para una decisión posterior.

1. Definir la relación entre propietario, proyecto y tareas. Proponer migraciones y políticas RLS que impidan consultar, modificar o asociar tareas a proyectos ajenos.
2. Implementar la lista de proyectos, creación y selección de proyecto, y el tablero con estados vacíos, de carga y de error.
3. Permitir crear y editar tareas y cambiarlas de columna con un control accesible por teclado y en móvil. Probar la persistencia al recargar y la recuperación ante errores al guardar.
4. Verificar el aislamiento con dos cuentas, tanto desde la interfaz como directamente en las pruebas de base de datos.

**Criterio de salida.** Una persona crea un proyecto y una tarea, la mueve a «En curso», recarga y la encuentra en la columna correcta. Otra cuenta no puede leerla ni modificarla, aunque conozca su identificador. El tablero funciona sin depender de B ni de C.

## 4. Completar roles, segundo factor y federación

- Coordinar con el responsable de identidad la federación de OpenLDAP en modo de solo lectura, la sincronización y el mapeo de grupos a los roles `usuario` y `admin`.
- Comprobar que el rol de usuario permite trabajar con datos propios. La administración de identidades y roles se gestiona en Keycloak. Verificar que no concede acceso implícito a tableros ajenos.
- Configurar el enrolamiento TOTP por QR, el segundo factor obligatorio al iniciar una nueva sesión de Keycloak y los códigos de recuperación.
- Verificar que el correo de cada usuario es único y está verificado en el realm. B identifica al destinatario por ese correo porque los identificadores locales de Supabase son independientes.

**Criterio de salida.** Una persona federada completa el enrolamiento, inicia sesión con OTP y accede a ambos sistemas sin duplicar su cuenta en cada uno. Un código inválido o la falta del rol requerido impiden el acceso correspondiente.

## 5. Conectar «Enfocar» con el temporizador

**Decisión confirmada.** Pulsar «Enfocar» envía una solicitud pendiente. Solo «Empezar» en B inicia el bloque. El envío por sí solo no cambia el estado de la tarea.

1. Validar con B y C el contrato provisional y la operación de envoltura de C. Primero probar con servicios simulados y después con el entorno integrado.
2. Proponer un selector de duración de 1 a 240 minutos. Al enviar, el servidor de A comprueba la sesión y la propiedad de la tarea, consulta su título y obtiene el correo verificado de la identidad.
3. Preparar el mensaje con `nonce`, `issuedAt`, `email`, `taskTitle` y `minutes`. Cifrarlo en el servidor de A con AES-256-GCM y solicitar a C que envuelva la clave de datos con el permiso `kms-encrypt`. Solo C accede a Azure Key Vault. El permiso `kms-decrypt` corresponde a B.
4. Enviar el sobre por HTTPS a `POST /api/integracion/focus` con un token de servicio de A para la audiencia `focus-b` y el rol `invoke-focus`. Evitar que los secretos, los tokens o el contenido de la tarea aparezcan en URLs o registros.
5. Tras un HTTP 201, abrir `/focus` en B y mostrar la solicitud en «Desde Tareas». Si hay una sesión activa o pausada, conservar la solicitud pendiente hasta que se pueda iniciar.
6. Prevenir dobles envíos, conservar el mismo nonce al reintentar la misma operación y tratar el 409 como solicitud ya recibida. Probar mensaje alterado o vencido, permisos insuficientes e indisponibilidad de B o C. Mantener la tarea disponible ante errores.

**Criterio de salida.** Al enviar una tarea de 25 minutos, solo la cuenta correcta ve la solicitud. El temporizador permanece detenido hasta pulsar «Empezar». Se inicia un único bloque de 25 minutos y un reintento no crea otro.

## 6. Validar, desplegar y preparar la demostración

- Ejecutar pruebas unitarias de validación y estados, pruebas SQL de aislamiento y pruebas de navegador del recorrido completo. Comprobar tipos, lint y compilación de producción.
- Configurar CodeQL para JavaScript y TypeScript, ESLint y `npm audit` en GitHub Actions para cada push y pull request. Clasificar hallazgos por severidad y CWE, corregirlos y conservar evidencia antes y después. Coordinar los informes de B y C con sus responsables.
- Verificar en los despliegues separados las URLs de retorno, HTTPS, sesiones, roles y conectividad entre servicios. Documentar configuración, recuperación ante fallos y guion de demo sin incluir secretos.

**Criterio de salida.** Repetir el flujo con dos cuentas en el entorno desplegado, demostrar el aislamiento y reunir las evidencias de los seis criterios de evaluación.

| Criterio de la presentación | Puntos | Evidencia |
| --- | ---: | --- |
| Autenticación | 16 | Acceso exclusivo por Keycloak y rechazo de acceso anónimo |
| Autorización | 16 | Acceso ajeno denegado y permisos separados para los servicios |
| SSO | 20 | Paso de A a B sin volver a ingresar credenciales |
| Segundo factor | 18 | Enrolamiento y pruebas con OTP válido e inválido |
| Federación | 10 | Usuario de OpenLDAP reconocido en A y B |
| KMS | 20 | Solicitud cifrada aceptada, repetición rechazada y un solo bloque iniciado |

## Dependencias y decisiones antes de implementar

- **Producto.** Confirmar las columnas, campos y operaciones mínimas de la fase 3 y el selector de minutos de la fase 5. El flujo de confirmación en B ya está decidido.
- **Infraestructura.** Confirmar disponibilidad del proyecto Supabase de A, despliegue independiente, cliente Keycloak, usuarios de prueba y servicio C. Las pruebas simuladas no sustituyen la prueba entre servicios reales.
- **Aprobaciones.** Revisar por separado las dependencias nuevas, los esquemas y migraciones, las reglas de acceso y los cambios de contratos o requisitos antes de aplicarlos. Este plan no modifica las especificaciones de B.

## Referencias de trabajo

- Presentación `Proyecto_Integrador_FocusSuite.pptx`, diapositivas 2 a 14.
- [Contrato provisional de B](../timerFocus/docs/integracion-focus.md).
- [Escenarios de recepción y aceptación de solicitudes](../timerFocus/openspec/changes/integrate-focussuite-b/specs/inbound-focus/spec.md).
- [Decisión de arquitectura e identidad de B](../timerFocus/docs/adr/0001-stack-web-y-supabase.md).
- [Configuración del entorno integrado de B](../timerFocus/docs/deployment.md).