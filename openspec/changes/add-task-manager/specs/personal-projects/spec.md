# Spec Delta

## Purpose

Organizar el trabajo en proyectos privados, cada uno con su propio tablero y con un archivo recuperable por su propietario.

## ADDED Requirements

### Requirement: Proyecto obligatorio y tablero único
El Sistema A SHALL permitir crear, renombrar y seleccionar proyectos personales con nombre no vacío. Cada proyecto tiene un tablero y cada tarea pertenece a un solo proyecto.

#### Scenario: Primera visita sin proyectos
- **WHEN** una persona sin proyectos activos abre el gestor
- **THEN** se ofrece crear un proyecto y no se pueden guardar tareas sin proyecto

#### Scenario: Nombre inválido
- **WHEN** se intenta crear o renombrar un proyecto con un nombre vacío o compuesto solo por espacios
- **THEN** se indica el error y se conserva el estado anterior

#### Scenario: Selección y edición
- **WHEN** la persona crea dos proyectos, renombra el primero y lo selecciona tras recargar
- **THEN** ve el nombre actualizado y únicamente las tareas de ese proyecto

### Requirement: Identidad visual del proyecto
El gestor SHALL permitir editar el nombre, descripción, color e icono del proyecto y conservarlos al archivar y restaurar. El nombre identifica al proyecto aunque no se pueda distinguir su color.

#### Scenario: Personalización persistente
- **WHEN** se asignan una descripción, un color y un icono a Universidad, se recarga y luego se archiva y restaura el proyecto
- **THEN** se conservan los datos y el proyecto es reconocible por nombre e identidad visual en navegación, tareas, calendario y resumen

### Requirement: Privacidad de proyectos y tareas
En el espacio de cuenta, el Sistema A SHALL limitar las consultas y cambios de cada proyecto y sus tareas a la cuenta propietaria, incluso para identidades administrativas y registros archivados.

#### Scenario: Acceso mediante identificador ajeno
- **WHEN** otra cuenta con rol usuario o admin intenta listar, leer, editar, archivar o restaurar datos ajenos por su identificador
- **THEN** no obtiene su contenido ni consigue modificarlo

#### Scenario: Vistas compartidas entre proyectos propios
- **WHEN** se consulta Mi día, Próximas, calendario, etiquetas, rutinas, notificaciones o dashboard con una cuenta distinta
- **THEN** no se revelan tareas, metadatos, avisos ni cifras de otros propietarios

#### Scenario: Asociación a proyecto ajeno
- **WHEN** alguien envía una tarea indicando el identificador de un proyecto de otra cuenta
- **THEN** se rechaza la operación sin crear ni reasignar tareas

### Requirement: Archivo recuperable de proyectos
El Sistema A SHALL permitir archivar y restaurar proyectos propios sin borrado definitivo y sin cambiar el estado ni el archivo individual de sus tareas.

#### Scenario: Archivo de un tablero
- **WHEN** la persona archiva un proyecto
- **THEN** desaparece de la selección activa, permanece en el archivo de proyectos y sus tareas quedan fuera del trabajo activo

#### Scenario: Operaciones sobre proyecto archivado
- **WHEN** se intenta crear, editar, mover, archivar, restaurar o enfocar una tarea de un proyecto aún archivado
- **THEN** la operación se rechaza sin alterar el tablero

#### Scenario: Restauración con estados mixtos
- **WHEN** se restaura un proyecto que contenía una tarea en curso y otra archivada individualmente
- **THEN** el proyecto vuelve al selector, la primera reaparece en En curso y la segunda permanece en el archivo de tareas
