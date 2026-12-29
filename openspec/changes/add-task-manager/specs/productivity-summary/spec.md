# Spec Delta

## Purpose

Resumir el estado del trabajo personal y el avance de cada proyecto en una sección independiente de la planificación diaria.

## ADDED Requirements

### Requirement: Resumen general
El dashboard SHALL mostrar tareas completadas, pendientes de terminar y vencidas, un resumen semanal de actividad y la distribución por prioridad de las tareas de proyectos activos, sin contar subtareas como tareas principales.

#### Scenario: Indicadores coherentes
- **WHEN** hay una tarea hecha esta semana, una en curso y otra pendiente vencida
- **THEN** se identifica una completada, dos sin terminar y una vencida dentro de las dos sin terminar, sin duplicar la vencida en el total

#### Scenario: Actividad y prioridades
- **WHEN** se completa esta semana una tarea de prioridad alta y queda otra sin prioridad
- **THEN** el resumen semanal refleja la finalización y la distribución permite distinguir la prioridad alta de la ausencia de prioridad

#### Scenario: Navegación
- **WHEN** se consulta el dashboard y se vuelve al inicio
- **THEN** Mi día sigue siendo la pantalla principal

### Requirement: Progreso por proyecto
El gestor SHALL mostrar el porcentaje de tareas hechas respecto de las tareas del proyecto sin archivar, excluyendo ocurrencias omitidas y elementos individuales de una checklist.

#### Scenario: Tareas con subtareas
- **WHEN** una de cuatro tareas está hecha y otra conserva el estado En curso aunque su checklist esté completa
- **THEN** el progreso del proyecto es 25 % y solo sube a 50 % al marcar también la segunda tarea como Hecha

#### Scenario: Proyecto sin tareas
- **WHEN** un proyecto está vacío o todas sus tareas se han archivado
- **THEN** se indica que no hay tareas para calcular el avance, sin presentar un porcentaje inválido

#### Scenario: Cambio del conjunto de tareas
- **WHEN** se reabre, archiva o restaura una tarea
- **THEN** se recalculan los indicadores correspondientes sin duplicar tareas ni alterar proyectos ajenos
