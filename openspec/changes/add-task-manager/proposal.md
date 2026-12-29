# Proposal

## Why

FocusSuite necesita un gestor donde organizar proyectos, elegir el trabajo de hoy y seguir las rutinas antes de conectar la identidad y el temporizador. La vista previa actual solo conserva una tarjeta en memoria. El primer objetivo es que las personas puedan trabajar en el mismo navegador entre sesiones sin depender de servicios externos.

## What Changes

- Entregar en once fases. Las fases 2 a 8 completan y prueban el gestor en el navegador con IndexedDB. La fase 9 incorpora Supabase, acceso exclusivo por Keycloak, roles, SSO, OTP y OpenLDAP. Las fases 10 y 11 cubren el envío a B y la entrega verificada.
- Abrir «Mi día» con selección automática y manual. Compartir tareas entre Mi día, Próximas, Kanban, Lista y Calendario. Mantener el dashboard como sección independiente.
- Personalizar proyectos con nombre, descripción, color e icono. Editar, archivar y restaurar proyectos y tareas. Organizar las tareas con prioridad, etiquetas, horarios opcionales y checklist con confirmación al terminar.
- Configurar rutinas diarias, semanales o mensuales, conservar resultados por fecha y ofrecer varios avisos internos recuperables al reabrir la aplicación.
- Mantener «Enfocar» para tareas en Pendiente o En curso. A envía una solicitud cifrada sin mover la tarea y la persona confirma «Empezar» en B.

Quedan fuera la colaboración, el borrado definitivo de proyectos y tareas, las columnas configurables, el orden manual dentro de una columna, los avisos externos, las estimaciones, la sincronización de tiempos desde B y el inicio automático de bloques.

## Capabilities

### New Capabilities

- `local-workspace` — Uso local, navegación, persistencia y separación de datos respecto a las cuentas.
- `personal-projects` — Proyectos personalizables, selección, privacidad y archivo reversible.
- `task-board` — Tareas, Kanban, lista, fechas, etiquetas, checklist y filtros.
- `task-planning` — Mi día, Próximas y calendario diario, semanal y mensual.
- `routines-reminders` — Ocurrencias independientes, historial y centro de notificaciones.
- `productivity-summary` — Métricas generales, actividad semanal y progreso por proyecto.
- `suite-access` — Acceso federado a datos de cuenta y permisos de uso.
- `focus-handoff` — Envío autenticado al temporizador, confirmación y reintentos.

### Modified Capabilities

## Impact

El código de Next.js existente se conserva como base. El almacenamiento local es provisional, sin aislamiento por cuenta ni sincronización entre dispositivos. La autorización y la persistencia remota tendrán su propia verificación antes de habilitar el servicio privado. A tendrá despliegue y Supabase independientes. Solo C se comunica con Azure Key Vault. Se mantiene el contrato de B.
