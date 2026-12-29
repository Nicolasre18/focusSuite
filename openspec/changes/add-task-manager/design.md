# Design

## Context

La base de A incluye Next.js, una tarjeta de demostración y pruebas de arranque. Solo se han verificado las tareas 1.1 a 1.4. El [plan inicial](../../../PLAN-SISTEMA-A.md) conserva el contexto histórico. Para el orden de trabajo rigen las once fases de [tasks.md](tasks.md) y el alcance de [proposal.md](proposal.md). El temporizador ya define la recepción de solicitudes pendientes en `timerFocus/docs/integracion-focus.md`.

## Goals / Non-Goals

**Goals**

- Entregar navegación y gestión diaria utilizables en un navegador antes de configurar la identidad.
- Compartir las reglas de negocio y los criterios de aceptación entre la versión local y la futura versión privada.
- Verificar datos y permisos de dos cuentas antes de habilitar el envío al temporizador.

**Non-Goals**

- Sincronización automática entre almacenes, selección implícita del propietario de datos locales, garantías de funcionamiento sin red o ejecución en segundo plano con la aplicación cerrada.
- Compartir bases, sesiones locales o credenciales con B. No se modifica B ni se construye el servicio C dentro del gestor.

## Decisions

### 1. Separación de responsabilidades

Mantener Next.js con App Router, React, TypeScript y Tailwind. La vista previa sirve de referencia visual y de prueba aislada. Mi día será la entrada del gestor. Conservar la posibilidad de verificar el ejemplo y su reinicio al recargar, sin introducir datos ficticios en proyectos reales.

Las reglas de validación, fechas, recurrencia, filtros y progreso viven en funciones puras de dominio. Reciben el día y la hora de referencia para que Vitest pueda probar cambios de fecha. La interfaz solicita operaciones concretas de lectura y escritura a una capa de persistencia. Ninguna vista mantiene su propia copia persistente de las tareas. No adelantar un ORM, sincronizador ni dependencias nuevas.

### 2. Persistencia por etapas

En las fases 2 a 8, inicializar IndexedDB desde el cliente una vez disponible el navegador. Distinguir carga, espacio vacío y error. Los objetos relacionados se guardan en transacciones y una vista solo confirma el cambio después de completarse la escritura. Usar versiones de esquema y ensayar actualizaciones conservando datos. Si falla la apertura o una escritura, indicar el error y permitir reintentar sin borrar el almacén.

IndexedDB permite transacciones y consultas de registros relacionados sin serializar todo el espacio en una clave de LocalStorage. El alcance es el origen y perfil de navegador. Otro usuario de ese perfil puede ver los datos y borrar los datos del sitio puede eliminarlos. El modo local se identifica explícitamente y se usa con datos de prueba. Una sesión remota ausente o caducada nunca cambia automáticamente a modo local.

En la fase 9, habilitar un entorno de cuenta independiente con Supabase de A. Usar Server Components para lecturas y Server Actions para escrituras autorizadas. Verificar el mismo conjunto de recorridos en ambos entornos. Pasar a una cuenta no importa, borra ni asocia registros locales automáticamente.

### 3. Datos compartidos

| Registro | Reglas de consistencia |
| --- | --- |
| Proyecto | Identificador estable, nombre no vacío, descripción, color, icono y marca de archivo. El proyecto identifica su tablero. |
| Tarea | Un solo proyecto, título recortado de 1 a 200 caracteres, descripción, prioridad, estado, inicio y finalización opcionales, instante de completado y archivo individual. |
| Etiqueta | Identidad, nombre y color reutilizables en el mismo espacio. Las tareas referencian etiquetas para evitar copias divergentes. |
| Checklist | Elementos de una tarea con texto y marca. Su progreso es independiente del estado de la tarjeta. |
| Selección diaria | Par único de día local y tarea. La selección no reprograma el trabajo. |
| Rutina y ocurrencia | Regla de calendario y ocurrencias identificadas por rutina y fecha programada original. Cada resultado se conserva por separado. |
| Recordatorio y aviso | Referencia a la tarea u ocurrencia, momento previsto y constancia de entrega para distinguir avisos pendientes de los ya presentados. |

Archivar un proyecto altera solo su marca. Una tarea aparece en el tablero cuando ambas marcas están vacías. Restaurar un proyecto conserva el archivo individual. Restaurar una tarea requiere un proyecto activo. Se evita sobrescribir las marcas de las tareas mediante actualizaciones en cascada.

### 4. Vistas, calendario e indicadores

- Arrastre y selector invocan la misma transición entre Pendiente, En curso y Hecha. El orden de la lista es de presentación. Mantener búsqueda parcial por título sin distinguir mayúsculas y combinar filtros por intersección.
- Mantener día civil y hora opcional separados para conservar la precisión. Distinguir la finalización programada del momento real de completar la tarea. Una hora sin día no identifica un momento programable.
- Para Mi día, separar completadas hoy, vencidas pendientes, programadas para hoy y selección manual restante, en ese orden de clasificación. Usar el identificador de tarea para evitar duplicados. Recalcular al cambiar el día y al recuperar el foco, sin reiniciar el estado de las tareas.
- Próximas ordena fechas futuras. El calendario representa la misma actividad en día, semana o mes. El calendario de proyecto limita el conjunto visible. Una tarea sin programación sigue disponible en Kanban y lista y puede incluirse manualmente en Mi día.
- El dashboard calcula cifras sobre tareas de proyectos activos sin archivar ni omitir. Vencidas es un subconjunto del trabajo abierto. El porcentaje por proyecto divide tareas hechas por tareas computables. La checklist usa sus propios elementos y completar el último solicita confirmación antes de cambiar el estado principal.

### 5. Rutinas y avisos dentro de la aplicación

Generar las ocurrencias necesarias para el intervalo consultado y recuperar las fechas transcurridas desde la última revisión. Usar una clave única por rutina y fecha para evitar duplicados al reabrir o consultar rangos superpuestos. La omisión es un resultado de la ocurrencia, no una cuarta columna. No cerrar automáticamente registros atrasados.

Programar varios avisos por tarea, referidos al inicio o a la finalización. Con la aplicación abierta, recoger los avisos cuyo momento haya llegado. Al reabrir, recuperar los pendientes sin adelantar los futuros. Registrar cada entrega por recordatorio y ocurrencia de forma atómica en el centro de notificaciones. No se depende de que un temporizador del navegador permanezca activo durante el cierre.

### 6. Identidad y privacidad de cuenta

Usar Supabase Auth con el proveedor Keycloak, código de autorización y PKCE. Registrar el retorno del proveedor en el cliente OIDC de A y limitar los destinos de la aplicación. Validar la identidad en servidor con claims verificados. Deshabilitar Email y las vías alternativas de registro local. Cerrar la sesión de A termina su sesión local. La sesión del realm tiene un ciclo de vida independiente.

Keycloak admite solo a los grupos autorizados para el cliente de A. Verificar la asignación de usuario o admin desde una fuente de confianza, incluida la denegación para identidades sin rol. Configurar OpenLDAP en lectura, mapeo de grupos y atributos, sincronización, correos únicos verificados y OTP en el realm. El rol admin permite administrar identidades en Keycloak y sigue sujeto a la propiedad de cada registro en A. Un permiso global de lectura rompería esa separación.

En el proyecto Supabase propio de A, tras revisar y aprobar esquema, migraciones y políticas, asignar propietario por identidad local de Supabase a proyectos y otros datos del espacio personal.

Derivar la propiedad de la tarea de su proyecto mediante una clave foránea. Así se evita mantener dos propietarios que puedan divergir. Indexar el propietario de proyecto y la relación de tareas con su proyecto. Aplicar RLS a lecturas y escrituras para comprobar la propiedad de las filas anteriores y nuevas. Restringir cambios de propietario o proyecto y denegar el borrado definitivo. Reservar las transiciones que requieren comprobar el proyecto activo para operaciones atómicas con permisos del usuario, incluyendo carreras con el archivo del proyecto. Extender el aislamiento a etiquetas y relaciones, selección diaria, checklists, rutinas, ocurrencias, avisos y agregados del dashboard.

### 7. Entrega al temporizador

Habilitar «Enfocar» en la fase 10 para tareas elegibles de una cuenta autorizada. Una ocurrencia omitida queda fuera del trabajo activo. La checklist, las etiquetas y los recordatorios no forman parte del mensaje.

Seguir el contrato provisional de B. Desde el formulario enviar la identidad de la tarea, los minutos y la referencia del intento. Al confirmar, el servidor vuelve a validar sesión, propiedad, estado y archivo, obtiene el título actual y el correo verificado. No confiar en un destinatario del formulario. Rechazar duraciones fuera de 1–240 minutos.

- Crear un nonce UUID v4 por operación y una marca de emisión en milisegundos del servidor. Mantener el nonce al reintentar la misma operación y distinguirlo del IV de cifrado. Bloquear dobles pulsaciones mientras se envía.
- Cifrar el contenido UTF-8 con los campos `nonce`, `issuedAt`, `email`, `taskTitle` y `minutes` siguiendo el sobre v1 de B. Usar las primitivas estándar del servidor para AES-256-GCM con clave nueva de 32 bytes, IV de 12 y etiqueta separada de 16. Delegar la envoltura a C con `kms-encrypt`. Solo C accede a Azure y solo B obtiene `kms-decrypt`.
- Enviar a `POST /api/integracion/focus` por HTTPS un sobre de hasta 16 KiB con `v`, `wrappedKey`, `iv`, `ciphertext` y `tag`. Usar base64url sin relleno para binarios y el token de servicio de A con audiencia `focus-b` y rol `invoke-focus`. B exige una antigüedad desde cero hasta menos de cinco minutos. Probar el contrato sin registrar claves, cuerpos ni tokens.
- Con 201, abrir la ruta fija `/focus` de B. Con 409, indicar recepción anterior y ofrecer consultar B. Ante 400, 401 o 403, evitar reintentos automáticos. Ante indisponibilidad o respuesta incierta, permitir reintento controlado con el mismo nonce. B mantiene el control de «Empezar» y del bloqueo por sesión activa o pausada.

La API de B evita que A necesite acceso directo a sus tablas. El Kanban se guarda independientemente de las llamadas de red a B y C.

## Risks / Trade-offs

- [Correo reasignado] → Coordinar correos únicos verificados y revisar solicitudes pendientes antes de reutilizar direcciones en el directorio.
- [Diferencias de reloj o de contrato] → Verificar la hora de ambos servidores y ejecutar pruebas de compatibilidad con servicios simulados y reales.
- [Permisos inconsistentes] → Verificar denegación desde las operaciones de servidor y directamente en la base con dos cuentas, incluida una administrativa.
- [Caída de C o B] → Acotar las esperas del envío y permitir usar el tablero sin la integración. Una caída de Keycloak puede impedir nuevos accesos.
- [Volumen creciente] → Medir el tamaño de los tableros antes de añadir paginación o trasladar los filtros al servidor.
- [Pérdida del almacenamiento del navegador] → Explicar sus límites y usar datos de prueba mientras no exista el espacio de cuenta.
- [Duplicación de ocurrencias o avisos] → Probar reinicios y rangos superpuestos con un reloj controlado y una identidad única por resultado.

## Migration Plan

1. Mantener la base verificada y aplazar 1.5 hasta la fase 9. Validar el gestor local de las fases 2 a 8 con recargas, errores de almacenamiento, teclado y móvil.
2. Al autorizar 1.5 y la fase 9, preparar entornos independientes de A. Validar en una base vacía el acceso, permisos y la equivalencia de operaciones con dos cuentas. No trasladar datos de B ni subir registros del navegador.
3. Activar el envío real tras probar el contrato con C y B. En la fase 11 validar controles de acceso, auditoría y demostración antes de publicar.
4. Si falla la integración, deshabilitar el envío y mantener el gestor. Si hay una regresión, volver al despliegue compatible anterior sin exponer datos de cuenta en modo local. Evaluar la recuperación de la base por separado antes de cualquier cambio destructivo.
