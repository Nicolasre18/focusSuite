# Spec Delta

## Purpose

Planificar el trabajo entre proyectos desde una pantalla de inicio diaria, una agenda de próximas tareas y un calendario que comparten los mismos registros.

## ADDED Requirements

### Requirement: Inicio diario híbrido
El gestor SHALL abrir Mi día como inicio del espacio de trabajo y reunir tareas de proyectos activos en Vencidas, Para hoy, Añadidas manualmente y Completadas. Cada tarea se muestra una sola vez. Se excluyen proyectos y tareas archivados y ocurrencias omitidas.

#### Scenario: Selección automática
- **WHEN** hay una tarea abierta vencida ayer, una programada para hoy y una completada hoy en distintos proyectos
- **THEN** aparecen respectivamente en Vencidas, Para hoy y Completadas, con su proyecto identificable

#### Scenario: Selección manual sin reprogramar
- **WHEN** el miércoles se añade manualmente una tarea que vence el viernes
- **THEN** se muestra en Añadidas manualmente, conserva su vencimiento del viernes y mantiene su registro en el proyecto original

#### Scenario: Coincidencia de criterios
- **WHEN** una tarea añadida manualmente pasa a estar programada para hoy y después se completa
- **THEN** aparece primero una vez en Para hoy y después solo en Completadas

#### Scenario: Cambio de día
- **WHEN** llega el día siguiente o se vuelve a abrir la aplicación otro día
- **THEN** la selección manual anterior deja de incluir tareas por sí sola, se recalculan los grupos y las fechas y estados guardados no cambian

### Requirement: Próximas
La vista Próximas SHALL ordenar cronológicamente el trabajo pendiente programado para días posteriores a hoy entre proyectos activos.

#### Scenario: Planificación futura
- **WHEN** hay una tarea para pasado mañana, otra para mañana y otra sin fecha
- **THEN** se muestra primero la de mañana y luego la de pasado mañana, sin asignar fecha a la tercera

### Requirement: Calendario compartido
El gestor SHALL ofrecer calendario diario, semanal y mensual con alcance global o de proyecto, respetando fechas sin hora y actividades con horario.

#### Scenario: Cambio de escala
- **WHEN** se consulta una actividad de 14:00 a 16:00 junto a una tarea del mismo día sin hora y se cambia entre las tres escalas
- **THEN** ambas conservan su fecha, el intervalo mantiene sus horas y la tarea sin hora no se convierte en una cita de medianoche

#### Scenario: Calendario de un proyecto
- **WHEN** se limita el calendario a un proyecto
- **THEN** quedan fuera los eventos de otros proyectos sin modificar ninguna tarea

### Requirement: Coherencia entre vistas
El gestor SHALL reflejar los cambios confirmados en Mi día, Próximas, Kanban, Lista y Calendario según la fecha, estado, proyecto, archivo y filtros de cada vista.

#### Scenario: Reprogramación y archivo
- **WHEN** una tarea de mañana se reprograma para hoy y después se archiva
- **THEN** pasa de Próximas a Mi día, cambia de fecha en el calendario y al archivarse deja de aparecer en las cinco vistas activas
