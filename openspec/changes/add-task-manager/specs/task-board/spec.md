# Spec Delta

## Purpose

Permitir organizar y localizar las tareas de un proyecto mediante un tablero de tres estados y una lista ordenable accesibles desde escritorio y móvil.

## ADDED Requirements

### Requirement: Alta y edición de tareas
El Sistema A SHALL permitir crear y editar tareas en el proyecto activo con título obligatorio de hasta 200 caracteres tras recortar espacios externos y con descripción, prioridad (baja, media o alta), inicio y finalización opcionales. La tarea nueva comienza en Pendiente.

#### Scenario: Alta mínima
- **WHEN** se guarda una tarea escribiendo únicamente un título válido
- **THEN** tras recargar figura en Pendiente, sin prioridad ni fecha asignadas

#### Scenario: Edición de campos
- **WHEN** la persona cambia el título, añade una descripción, elige prioridad alta y asigna una fecha límite
- **THEN** los cambios se conservan al recargar sin cambiar de proyecto ni de columna y los campos opcionales se pueden volver a vaciar

#### Scenario: Validación de entradas
- **WHEN** se envía un título vacío, solo espacios, más de 200 caracteres, una prioridad desconocida o una fecha inexistente
- **THEN** se señala el campo inválido, se conservan los datos para corregirlos y no se guarda el cambio

### Requirement: Movimiento libre entre estados
El tablero SHALL mostrar exactamente Pendiente, En curso y Hecha y permitir cualquier transición mediante arrastre o selector de estado accesible por teclado y en móvil.

#### Scenario: Arrastre y persistencia
- **WHEN** se arrastra una tarjeta de Pendiente directamente a Hecha
- **THEN** al recargar aparece una sola vez en Hecha con sus datos intactos

#### Scenario: Reapertura mediante selector
- **WHEN** la persona cambia una tarea de Hecha a En curso con el selector sin usar el ratón
- **THEN** la tarea vuelve a En curso y el cambio persiste

#### Scenario: Error al mover
- **WHEN** falla el guardado de una transición
- **THEN** la tarjeta queda en la última columna confirmada y se muestra un error que permite reintentar

### Requirement: Búsqueda y filtros combinados
El tablero SHALL mostrar únicamente tareas sin archivar del proyecto seleccionado que cumplan simultáneamente la búsqueda parcial por título sin distinguir mayúsculas y los filtros activos de prioridad, etiqueta y fecha de finalización.

#### Scenario: Combinación de criterios
- **WHEN** se busca «informe» con prioridad alta y vencimiento hoy
- **THEN** se muestra «Informe final» si cumple ambos filtros y se excluyen coincidencias solo en descripción, de otra prioridad o de otro proyecto

#### Scenario: Límites del calendario
- **WHEN** se filtra por Vencidas, Hoy, Próximas o Sin fecha
- **THEN** se incluyen respectivamente fechas de finalización anteriores, iguales o posteriores al día local actual o tareas sin fecha de finalización, conservando cada tarjeta en su columna

#### Scenario: Recuperar la vista completa
- **WHEN** la combinación no devuelve resultados y la persona borra la búsqueda y los filtros
- **THEN** se pasa del mensaje de ausencia de coincidencias al tablero completo del proyecto sin modificar tareas

### Requirement: Archivo individual reversible
El Sistema A SHALL permitir archivar y restaurar una tarea sin eliminarla definitivamente ni alterar sus datos o estado.

#### Scenario: Recuperación de una tarea
- **WHEN** se archiva una tarea de Hecha y luego se restaura desde el archivo del proyecto activo
- **THEN** deja de aparecer en el tablero y sus búsquedas mientras está archivada y vuelve a Hecha al restaurarse sin duplicados

### Requirement: Disponibilidad independiente
El tablero SHALL conservar sus operaciones de gestión cuando el temporizador o el servicio de cifrado no estén disponibles.

#### Scenario: Caída de un servicio externo
- **WHEN** B o C deja de responder y una persona con acceso al espacio crea y mueve una tarea
- **THEN** los cambios del tablero se guardan y persisten al recargar

### Requirement: Fechas y horas opcionales
La tarea SHALL admitir inicio y finalización independientes, cada uno con fecha y hora opcional. La hora requiere su fecha y la finalización no puede preceder al inicio.

#### Scenario: Horario parcial
- **WHEN** se guarda una tarea solo con fecha de finalización y otra con inicio y fin el mismo día de 14:00 a 16:00
- **THEN** ambas conservan su precisión al volver a abrirlas, sin inventar horas en la primera

#### Scenario: Intervalo inválido
- **WHEN** se intenta guardar un inicio a las 16:00 y un fin a las 14:00 del mismo día
- **THEN** se conserva el formulario, se indica el conflicto y no se modifica la tarea guardada

### Requirement: Lista ordenable por proyecto
El gestor SHALL mostrar las mismas tareas del proyecto en Kanban y lista compacta, con ordenamiento de lista y filtros combinables.

#### Scenario: Ordenar y editar
- **WHEN** la persona ordena la lista por vencimiento, cambia un estado y vuelve al Kanban
- **THEN** la tarjeta figura una sola vez en la columna correspondiente y el orden de la lista no se convierte en orden manual de tarjetas

### Requirement: Etiquetas personales
El gestor SHALL permitir crear etiquetas con nombre y color, asignar varias por tarea, reutilizarlas en otros proyectos del mismo espacio y filtrar por etiqueta junto con título, prioridad y fecha en las cinco vistas.

#### Scenario: Etiqueta transversal
- **WHEN** dos proyectos usan la misma etiqueta y se filtra por ella y por prioridad alta
- **THEN** cada vista muestra solo las coincidencias dentro de su ámbito y reconoce la etiqueta por nombre además de color

### Requirement: Checklist y progreso
Cada tarea SHALL permitir añadir, editar, eliminar y marcar elementos de su checklist. La tarjeta muestra el progreso según los elementos marcados y el total sin crear tareas independientes.

#### Scenario: Progreso parcial
- **WHEN** se marcan tres de cinco elementos
- **THEN** la tarea muestra 3/5 y 60 % y sigue siendo una única tarjeta

#### Scenario: Lista vacía
- **WHEN** se elimina el último elemento
- **THEN** no se muestra un porcentaje inválido ni se completa la tarea

### Requirement: Confirmación al terminar la checklist
El gestor SHALL preguntar si se desea marcar la tarea principal como Hecha al marcar el último elemento pendiente de una tarea abierta.

#### Scenario: Mantener estado
- **WHEN** la persona elige mantener el estado o cierra la confirmación
- **THEN** la checklist queda al 100 % y la tarea conserva su estado anterior

#### Scenario: Marcar como hecha
- **WHEN** la persona confirma la finalización
- **THEN** la tarea pasa a Hecha en todas las vistas y el resumen registra una única finalización
