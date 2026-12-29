# FocusSuite · Gestor de tareas

Sistema A de FocusSuite. La fase 5 reúne el trabajo de varios proyectos en Mi día, Próximas y Calendario. Las tareas también se pueden gestionar desde el Kanban y la lista de cada proyecto. Rutinas y estadísticas siguen pendientes.

## Arranque local en PowerShell

Usa Node.js 24.x con npm 11. Desde una copia limpia del proyecto, ejecuta en la carpeta que contiene `package.json` lo siguiente.

```powershell
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3210
```

Abre [Mi día](http://127.0.0.1:3210). Crea un proyecto, vuelve a Mi día y abre el menú lateral para seleccionarlo. En móvil usa «Abrir menú». Para detener el servidor pulsa Ctrl+C.

## Recorrido de proyectos y tareas

1. Crea un proyecto llamado Universidad. Asigna descripción, color e icono y verifica tras recargar que aparecen en el proyecto y su menú de edición.
2. En Universidad pulsa «Nueva tarea». Solo el título es obligatorio. Una nueva tarea aparece en Pendiente. Pulsa su título para editar descripción, prioridad, inicio y finalización. El límite de 200 se mide en unidades UTF-16 tras recortar espacios, como en el temporizador.
3. Prueba una fecha sin hora y un intervalo de 14:00 a 16:00. Cada hora necesita su fecha. La finalización no puede preceder al inicio. Si hay un error puedes corregirlo sin volver a rellenar los demás campos.
4. Crea un proyecto Trabajo y una tarea distinta. Cierra la pestaña y vuelve a abrir el mismo origen. Comprueba desde el menú que cada tarea pertenece únicamente a su proyecto.
5. Archiva una tarea de Universidad y después el proyecto entero. En «Archivados», restaura primero Universidad. Su tarea archivada sigue en el archivo hasta que la restaures por separado. Las tareas permanecen bloqueadas mientras su proyecto esté archivado.

## Tablero y lista

- En «Kanban», arrastra la tarjeta hasta la columna de destino. Puede pasar entre Pendiente, En curso y Hecha en cualquier dirección. Para reabrirla elige Pendiente o En curso. La posición dentro de la columna no se guarda.
- Con teclado, usa Tab hasta «Estado de» seguido del título. Cambia la opción con las flechas y confirma con Intro si el navegador abre el menú. En móvil, toca el selector de la tarjeta. El cambio queda visible cuando se confirma el guardado. Si falla se conserva la columna anterior y aparece «Reintentar».
- Pulsa «Lista» para ver las mismas tareas. El orden inicial es por vencimiento ascendente, con las tareas sin fecha al final. También puedes ordenar por título o prioridad. Edita una tarea, regresa a «Kanban» y comprueba que aparece una sola vez.
- En «Etiquetas» crea un nombre y elige un color. En el formulario de cada tarea puedes marcar varias etiquetas y reutilizarlas en otros proyectos. La búsqueda parcial se aplica al título. Puedes combinarla con prioridad, etiqueta y vencimiento. Vencidas, Hoy y Próximas comparan la fecha de finalización con el día local. «Limpiar filtros» también vacía la búsqueda.
- En «Subtareas» añade pasos, edítalos con el lápiz y elimínalos con la cruz de la fila. Marca tres de cinco y recarga para comprobar el 60 % en la tarjeta. Al marcar el último paso de una tarea abierta, «Mantener estado», Escape y el cierre del diálogo conservan el 100 % y el estado original. «Marcar como hecha» registra la finalización real. Recarga para comprobar el resultado en ambas vistas.

## Planificar entre proyectos

**Mi día** reúne las tareas de proyectos activos. Solo aparecen los grupos que tienen tareas. Una tarea hecha hoy se muestra en Completadas. Las demás tareas hechas quedan fuera. Entre las abiertas tienen prioridad las vencidas antes de hoy, seguidas de las programadas para hoy y las añadidas manualmente. Un intervalo cubre los dos extremos y los días intermedios. Una tarea con una sola fecha se programa ese día.

**Añadir a Mi día** permite buscar tareas abiertas por título, incluidas las que no tienen fecha. También puedes pulsar el sol de una tarjeta. El sol resaltado permite quitar la selección manual. El campo opcional `selectedDay` conserva el día local de la elección en IndexedDB 3. A medianoche, al volver a la pestaña o al abrir de nuevo, solo las selecciones del día vigente cuentan. No se modifica la fecha prevista ni el estado.

**Próximas** muestra cada tarea abierta una vez, bajo su siguiente fecha futura. Se ordenan los días y después las horas. Si el inicio ya pasó y el vencimiento es futuro, se usa el vencimiento. Una tarea sin fechas queda disponible en su proyecto.

**Calendario** empieza en el mes actual. Elige Día, Semana o Mes, cambia de periodo con las flechas o vuelve al actual con Hoy. La semana comienza el lunes. Pulsa una fecha o selecciónala con Tab e Intro para abrir ese día. El selector Proyecto limita el calendario al proyecto elegido. La cuadrícula señala cada día cubierto y la agenda presenta una sola fila por tarea en el primer día visible del intervalo. Los horarios se conservan y las tareas sin hora mantienen solo la fecha. En móvil, los puntos señalan actividad y la agenda identifica los proyectos por nombre e icono.

### Comprobar la coherencia entre vistas

1. Crea una tarea de prioridad alta con etiqueta y vencimiento futuro. Añádela a Mi día. Por ejemplo, el miércoles puedes adelantar una tarea del viernes y seguirá fechada para el viernes en Próximas y Calendario.
2. Busca parte del título y combina los filtros de etiqueta, prioridad y vencimiento en Mi día, Próximas, Calendario, Kanban y Lista. Los filtros se aplican al conjunto de cada vista y comparan la fecha de finalización. Cambia su estado a En curso y comprueba que se conserva al navegar.
3. Reprograma el vencimiento para hoy desde Próximas. La tarea sale de esa vista, aparece en Para hoy una sola vez y cambia de fecha en el calendario.
4. Archívala desde el calendario. Desaparece de las cinco vistas activas. Restáurala desde Archivados y recarga. La tarea vuelve en En curso a las vistas que corresponden a su fecha.

## Datos del navegador

- La aplicación usa IndexedDB sin credenciales. La base `focus-suite` conserva proyectos en `projects` desde la versión 1. La versión 2 añade el almacén `tasks` sin borrar proyectos. La versión 3 incorpora el almacén `labels` y conserva las tareas previas, que inicialmente no tienen etiquetas ni subtareas. El gestor confirma el alta cuando termina la transacción.
- Los datos pertenecen al origen y perfil del navegador. Mantén el mismo protocolo, host y puerto. Usar localhost en lugar de 127.0.0.1 abre otro espacio. Quienes usen el mismo perfil pueden ver estos datos. No hay sincronización entre dispositivos ni aislamiento por cuenta.
- Usa datos de prueba. Borrar los datos del sitio puede eliminar los proyectos. Si una pestaña anterior bloquea la actualización, ciérrala para que el proceso continúe automáticamente. Si falla la apertura, revisa los permisos de almacenamiento y pulsa «Reintentar». Si falla el guardado, revisa el espacio disponible y reintenta con el mismo formulario.
- [Ver ejemplo](http://127.0.0.1:3210/ejemplo) muestra una tarjeta independiente en memoria. Prueba «En curso» y «Hecha» con Tab y Espacio. La tarjeta vuelve a Pendiente al recargar y nunca se guarda en el gestor.

## Comprobaciones

Ejecuta estos comandos en orden. Antes de la primera prueba de navegador instala Chromium con `npx playwright install chromium` si no está disponible. Playwright arranca su propio servidor en el puerto 3211 y usa la última compilación de producción. Repite el build después de modificar la aplicación para evitar probar una versión anterior.

```powershell
npm run lint
npx tsc --noEmit
npm run test
npm run build
npm run test:e2e
```

Vitest verifica el ejemplo y las reglas de tareas, selección diaria, periodos del calendario, filtros, progreso y archivo. Playwright usa un reloj controlado para probar la medianoche y los cambios entre las cinco vistas. Playwright comprueba navegación, teclado, pantalla estrecha, separación del ejemplo, reapertura y actualización de IndexedDB y recuperación de fallos. También verifica los dos proyectos sin servicios externos y el bloqueo de escrituras desde otra pestaña. Con OpenSpec instalado, ejecuta `openspec validate add-task-manager --strict`.

## Configuración

La ruta `/` usa IndexedDB. La ruta `/cuenta` usa Supabase y requiere una sesión autorizada de A. Consulta la [guía de conexión](docs/supabase/conexion.md). Para preparar la futura conexión usa `.env` en la raíz de `focusSuite`, con las dos variables públicas de [.env.example](.env.example). La URL y la clave publicable deben corresponder al proyecto de A. Mantén las claves privadas fuera de las variables `NEXT_PUBLIC_*`. El archivo `.env` está excluido de Git.

### Propuesta SQL para Supabase

El [esquema inicial](docs/supabase/esquema-inicial.sql) está pensado para ejecutarse completo una sola vez desde SQL Editor en una base nueva de A. Es una propuesta para revisión, fuera de las migraciones automáticas. No modifica el temporizador, el proveedor de identidad ni los datos del navegador.

- `projects` y `labels` pertenecen a una cuenta de `auth.users`. Cada tarea hereda el propietario del proyecto. Los vínculos de etiquetas y los pasos se guardan en `task_labels` y `checklist_items`.
- `tasks.selected_day` guarda la selección manual vigente. Los campos opcionales vacíos de fecha, hora y prioridad se representan como `NULL`. Las vistas y el dashboard se calculan a partir de las tareas.
- `routines` contiene las reglas. Una ocurrencia ocupa una fila en `tasks` y es única por rutina y fecha original. `reminders` contiene los anticipos de cada tarea o rutina. `notifications` registra una entrega por tarea y recordatorio. El SQL no genera ocurrencias ni programa entregas por sí mismo. El cliente puede consultar y marcar avisos como leídos. La inserción queda reservada a la futura operación de entrega que valide el momento previsto.
- La propuesta de RLS exige una sesión con `app_metadata.provider = keycloak` y `app_metadata.focus_suite_role` igual a `usuario` o `admin`. Es un mapeo propuesto que deberá validarse en la fase de autenticación. La API queda cerrada a cuentas sin esa información. El rol lo debe asignar una fuente de confianza. Ningún rol de aplicación permite consultar proyectos ajenos.
- Quedan pendientes el flujo de inicio de sesión y las pruebas con cuentas reales. Completar el archivo de entorno no cambia el modo de almacenamiento.

## Decisión sobre dependencias

En la tarea 1.1 se aprobó mantener las versiones del temporizador para la base común. Se fijan las versiones directas en [package.json](package.json) y el árbol completo en [package-lock.json](package-lock.json).

| Uso | Versiones aprobadas |
| --- | --- |
| Aplicación | Next.js 16.4.6, React y React DOM 19.3.0, TypeScript 5.9.3 |
| Estilos | Tailwind CSS y su integración Turbopack 4.3.3 |
| Integración futura | Supabase SSR 0.12.7 y Supabase JS 2.119.2 |
| Verificación | Vitest 5.1.2, Playwright 1.65.1, ESLint 9.39.5 y eslint-config-next 16.4.6 |
| Tipos | Node 24.19.4, React 19.3.3 y React DOM 19.3.0 |

npm advierte que ESLint 9.39.5 está fuera de soporte. Revisar su actualización con la configuración de Next.js antes de cambiar la versión aprobada.

Consulta el [plan](PLAN-SISTEMA-A.md) y las [tareas de implementación](openspec/changes/add-task-manager/tasks.md).
