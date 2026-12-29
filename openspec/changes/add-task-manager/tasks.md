# Tasks

## 1. Base independiente de A

- [x] 1.1 Presentar las dependencias y versiones propuestas para aprobación. Registrar la decisión y verificar que cubren Next.js, React, TypeScript, Tailwind, Supabase SSR, Vitest y Playwright.
- [x] 1.2 Preparar la aplicación en la raíz de focusSuite tras la aprobación, conservando OpenSpec y el plan. Consultar la guía instalada de Next.js antes de escribir código y comprobar el arranque con `npm run dev`.
- [x] 1.3 Configurar lint, tipos, pruebas y compilación. Validar que `npm run lint`, `npx tsc --noEmit`, `npm run test` y `npm run build` funcionan sobre la base inicial con una prueba de arranque.
- [x] 1.4 Preparar la configuración de ejemplo y guía local de A. Verificar que se puede seguir desde una instalación limpia y que no contiene secretos ni accesos de B o Azure.
- [ ] 1.5 Configurar los entornos independientes autorizados de Vercel y Supabase. Comprobar que la URL de prueba sirve A y que su conexión apunta al proyecto propio.

**Orden de ejecución aprobado.** La tarea 1.5 está aplazada por decisión del usuario. Continuar por 2.1 sin Vercel, Supabase ni autenticación. Retomar 1.5 al entrar en la fase 9 con la autorización correspondiente. Las fases 2 a 8 se verifican localmente.

## 2. Diseño visual, navegación y estructura principal

- [x] 2.1 Definir la jerarquía visual y navegación adaptable de FocusSuite. Verificar en escritorio y móvil que Mi día es la entrada y se distinguen las vistas globales, los proyectos y las secciones auxiliares disponibles.
- [x] 2.2 Separar el espacio local de la tarjeta de ejemplo. Comprobar con Playwright que la demostración sigue funcionando y no crea proyectos o tareas al entrar al gestor.
- [x] 2.3 Preparar la capa de persistencia local con IndexedDB y documentar su alcance. Probar apertura inicial, actualización de versión, escritura fallida y reapertura desde el mismo origen sin credenciales.
- [x] 2.4 Añadir indicadores de guardado local y estados de carga, vacío y error. Comprobar foco visible, teclado, pantalla estrecha y recuperación de fallos sin confirmar datos no guardados.

## 3. Gestión local de proyectos y tareas

- [x] 3.1 Crear, seleccionar y editar proyectos con nombre, descripción, color e icono. Verificar nombre obligatorio, identidad visual y persistencia tras recargar.
- [x] 3.2 Implementar tareas vinculadas a un único proyecto activo. Probar con Vitest y navegador la creación en Pendiente, edición, títulos vacíos y de 1, 200 y 201 caracteres, descripción y prioridades opcionales.
- [x] 3.3 Implementar inicio y finalización con fecha y hora opcionales. Probar ausencia de fechas, fechas sin hora, horarios parciales e intervalos inválidos conservando los datos del formulario.
- [x] 3.4 Implementar archivo y restauración de proyectos y tareas. Verificar marcas independientes, bloqueo de cambios bajo un proyecto archivado y conservación de datos y estados tras restaurar.
- [x] 3.5 Documentar el recorrido y probar con Playwright dos proyectos en el mismo navegador sin servicios externos. Confirmar separación de tableros y persistencia al cerrar y reabrir.

## 4. Kanban, lista, etiquetas y subtareas

- [x] 4.1 Conectar arrastre y selector a la misma transición. Verificar con Playwright las seis transiciones entre estados, reapertura, uso por teclado y móvil, persistencia y recuperación tras error.
- [x] 4.2 Crear la lista compacta ordenable y conectarla a los mismos registros que el Kanban. Probar orden por vencimiento y edición sin duplicados al alternar vistas.
- [x] 4.3 Permitir crear etiquetas con nombre y color, asignar varias y reutilizarlas. Probar dos proyectos y verificar que se reconoce la etiqueta sin depender del color.
- [x] 4.4 Combinar búsqueda por título con filtros de prioridad, etiqueta y fecha. Probar coincidencias parciales, ayer, hoy, mañana, sin fecha, ausencia de resultados y limpieza de filtros.
- [x] 4.5 Implementar alta, edición, eliminación y marcado de elementos de checklist. Verificar progreso vacío, 3/5 y 100 %, confirmación, cancelación y cierre sin cambiar el estado principal.
- [x] 4.6 Documentar la interacción por teclado, arrastre y selector. Comprobar con Playwright que el progreso y los estados persisten al recargar.

## 5. Mi día, Próximas y calendario

- [x] 5.1 Construir Mi día con Vencidas, Para hoy, Añadidas manualmente y Completadas. Probar el caso de adelantar el miércoles una tarea del viernes sin duplicarla ni cambiar su fecha.
- [x] 5.2 Recalcular Mi día al cambiar el día local o reabrir. Con reloj controlado comprobar que termina la selección manual previa y se conservan los estados y fechas de las tareas.
- [x] 5.3 Ordenar cronológicamente las tareas futuras de Próximas. Verificar dos proyectos, tareas sin fecha y reprogramación para hoy.
- [x] 5.4 Incorporar calendario diario, semanal y mensual global y por proyecto. Comprobar periodos contiguos, fechas sin hora e intervalos con hora en las tres escalas.
- [x] 5.5 Probar y documentar la coherencia de las cinco vistas. Verificar búsqueda, filtros, cambios de estado, reprogramación, archivo y restauración de un mismo registro.

## 6. Recurrencias, rutinas y recordatorios

- [ ] 6.1 Representar reglas diarias, semanales con días elegibles y mensuales por fecha. Probar series cruzando semanas y meses, incluida la política de fechas mensuales inexistentes una vez acordada.
- [ ] 6.2 Generar ocurrencias independientes y recuperar fechas transcurridas al volver. Probar rangos superpuestos y reaperturas sucesivas sin duplicados.
- [ ] 6.3 Incorporar Rutinas e historial con acciones de completar y omitir por fecha. Probar lunes vencido, miércoles nuevo y omisión del lunes sin cambiar el miércoles ni crear una columna adicional.
- [ ] 6.4 Permitir varios recordatorios de inicio o finalización por tarea. Probar avisos un día antes, una hora antes y al vencimiento sin mezclar ocurrencias.
- [ ] 6.5 Crear el centro de notificaciones internas y recuperar avisos pendientes al volver. Verificar cierre, reapertura y recarga con un aviso transcurrido y otro futuro, sin depender de correo ni avisos del dispositivo.
- [ ] 6.6 Documentar el alcance de los avisos y verificar en navegador el recorrido de una rutina con dos recordatorios y su historial, incluyendo el comportamiento acordado tras completar u omitir.

## 7. Dashboard y estadísticas

- [ ] 7.1 Implementar los totales de tareas completadas, sin terminar y vencidas. Verificar que las vencidas no se suman dos veces y las subtareas no aumentan el total.
- [ ] 7.2 Añadir resumen semanal y distribución por prioridad. Probar el límite de semana y tareas sin prioridad.
- [ ] 7.3 Mostrar progreso por proyecto en el dashboard y en los proyectos. Verificar proyecto vacío, 1/4, cambio a 2/4, reapertura, archivo y exclusión de ocurrencias omitidas.
- [ ] 7.4 Documentar los criterios de cálculo y comprobar la navegación de ida y vuelta al dashboard conservando Mi día como inicio.

## 8. Experiencia de uso y accesibilidad

- [ ] 8.1 Revisar las cinco vistas, formularios y secciones auxiliares en móvil y escritorio. Corregir desbordamientos y comprobar legibilidad, contraste, foco y movimiento reducido.
- [ ] 8.2 Probar con teclado y pantalla táctil el recorrido desde crear un proyecto hasta restaurar una tarea. Verificar anuncios de error, gestión del foco y alternativas al arrastre.
- [ ] 8.3 Repetir el recorrido local sin credenciales, incluida la reapertura con rutinas y filtros. Ejecutar lint, tipos, Vitest, build y Playwright y registrar resultados y límites del modo local.

## 9. Supabase, autenticación, SSO y seguridad

**Dependencia.** Completar la tarea 1.5 antes de configurar el entorno integrado. Mantener separadas la verificación local y la de las cuentas.

- [ ] 9.1 Documentar el cliente OIDC de A, los retornos permitidos y el cierre local. Tras revisar y aprobar los cambios de autenticación, comprobar el acceso por Keycloak y el rechazo del registro y acceso local por contraseña.
- [ ] 9.2 Implementar inicio, retorno PKCE y cierre de sesión. Cubrir con Playwright el retorno cancelado y el nuevo acceso sin mostrar credenciales.
- [ ] 9.3 Verificar la sesión en páginas privadas y operaciones de servidor. Probar accesos anónimos y escrituras con sesión caducada sin revelar ni alterar datos.
- [ ] 9.4 Validar en un navegador limpio el paso A → B sin repetir credenciales y documentar la evidencia de sesiones locales separadas.
- [ ] 9.5 Coordinar y documentar la configuración aprobada de OpenLDAP en lectura, sincronización y grupos de Keycloak. Verificar que dos ingresos de la misma persona conservan una cuenta local y un correo único verificado.
- [ ] 9.6 Aplicar el control de roles con una fuente fiable. Verificar denegación sin rol y acceso autorizado para usuario y admin.
- [ ] 9.7 Habilitar el segundo factor aprobado y documentar recuperación. Verificar enrolamiento por QR, código inválido, sesión nueva con TOTP, recuperación y SSO de A a B con una persona federada.
- [ ] 9.8 Proponer el esquema remoto, operaciones atómicas y RLS de proyectos y datos relacionados. Documentar y obtener aprobación antes de aplicar migraciones. Verificar la creación desde una base local vacía.
- [ ] 9.9 Integrar persistencia de cuenta con servidor y Supabase. Repetir los recorridos de proyectos, tareas y archivo, incluidas marcas mixtas y bloqueos por proyecto archivado, con pruebas SQL y de navegador.
- [ ] 9.10 Validar en cuenta etiquetas, checklist, selección diaria, rutinas, avisos e indicadores. Comprobar paridad con los casos locales y ausencia de importación o sustitución automática al entrar, salir o caducar la sesión.
- [ ] 9.11 Probar RLS con pgTAP y `npx supabase test db`. Verificar dos propietarios, uno admin, lecturas, cambios, asociaciones ajenas, transferencia, archivo y prohibición de borrado definitivo, incluidos metadatos y cifras agregadas.
- [ ] 9.12 Documentar el recorrido de uso y reproducirlo con dos cuentas y B y C desconectados. Verificar creación, edición, movimiento, recarga y aislamiento de datos en interfaz, servidor y base de A, también al usar una cuenta admin.

## 10. Integración con el temporizador y KMS

- [ ] 10.1 Contrastar el contrato de B con el equipo de C y documentar envoltura, audiencias y roles. Validar con casos de prueba que A puede envolver e invocar B y que C le deniega desenvolver.
- [ ] 10.2 Añadir «Enfocar» y el selector de minutos. Probar en interfaz los dos estados permitidos, el valor inicial 25, límites 1 y 240, fracciones y valores fuera de rango.
- [ ] 10.3 Revalidar en servidor la tarea, su proyecto y el correo verificado. Probar que el cambio a Hecha, archivo o acceso ajeno entre apertura y confirmación evita toda llamada a B o C.
- [ ] 10.4 Preparar el sobre v1 y autenticar las llamadas desde el servidor. Verificar la compatibilidad con el contrato de B usando claves efímeras y servicios simulados, incluidos mensajes alterados, vencidos y permisos insuficientes.
- [ ] 10.5 Procesar 201, 400, 401, 403, 409, 503 y tiempos de espera. Simular doble clic y pérdida de respuesta, verificar reutilización del nonce, ausencia de duplicados y registros sin datos sensibles.
- [ ] 10.6 Probar con los servicios reales el envío de 37 minutos y la apertura de /focus. Comprobar visibilidad exclusiva del destinatario, confirmación manual, bloqueo con sesión activa o pausada y columna original intacta. Registrar el resultado y la recuperación ante caída de C.

## 11. Auditoría, pruebas y despliegue

- [ ] 11.1 Ejecutar CodeQL, ESLint y `npm audit` en GitHub Actions para push y pull request. Verificar ambas ejecuciones y documentar los resultados de A por severidad y CWE con evidencia antes y después de corregir hallazgos.
- [ ] 11.2 Ejecutar `npm run lint`, `npx tsc --noEmit`, `npm run test`, `npx supabase test db`, `npm run build`, `npx playwright test` y `openspec validate add-task-manager --strict`. Registrar los resultados y resolver regresiones antes de publicar.
- [ ] 11.3 Validar con dos cuentas en despliegues independientes el guion completo y el procedimiento de reversión. Entregar evidencias de autenticación, autorización, SSO, OTP, federación y KMS sin exponer datos sensibles.
