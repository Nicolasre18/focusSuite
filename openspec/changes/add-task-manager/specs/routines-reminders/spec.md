# Spec Delta

## Purpose

Repetir una actividad según el calendario elegido, distinguir el resultado de cada fecha y recuperar los recordatorios pendientes dentro de FocusSuite.

## ADDED Requirements

### Requirement: Frecuencias de rutina
El gestor SHALL admitir repetición diaria, semanal con uno o varios días seleccionados y mensual por día del mes. Cada fecha programada genera una única ocurrencia vinculada a su rutina y proyecto.

#### Scenario: Rutina diaria
- **WHEN** se consulta una rutina diaria durante tres días consecutivos
- **THEN** cada uno de esos días tiene una ocurrencia distinta

#### Scenario: Días elegidos
- **WHEN** se seleccionan lunes, miércoles y viernes
- **THEN** hay una ocurrencia por cada uno de esos días y ninguna los restantes

#### Scenario: Frecuencia mensual
- **WHEN** una rutina mensual se programa para el día 15
- **THEN** aparece una vez el día 15 de cada mes correspondiente

### Requirement: Historial independiente
El gestor SHALL conservar el resultado de cada ocurrencia y permitir completarla u omitirla individualmente. Las fechas posteriores no resuelven automáticamente las anteriores.

#### Scenario: Atraso y nueva ocurrencia
- **WHEN** el miércoles se abre una rutina cuya ocurrencia del lunes quedó pendiente y venció
- **THEN** el lunes sigue vencido y el miércoles tiene una tarea nueva, aunque el gestor permaneciera cerrado entre ambos días

#### Scenario: Omisión
- **WHEN** se omite la ocurrencia del lunes y se completa la del miércoles
- **THEN** el historial de Rutinas distingue la omisión de la finalización, el lunes sale de Vencidas y las ocurrencias siguientes conservan su programación

#### Scenario: Dos aperturas consecutivas
- **WHEN** el gestor se abre dos veces para un periodo ya generado
- **THEN** no se duplican tareas, resultados ni entradas del historial

### Requirement: Varios recordatorios internos
El gestor SHALL permitir varios recordatorios por tarea, incluidos avisos anteriores a una fecha u hora programada y en el momento programado. Los avisos se consultan dentro de FocusSuite en el centro de notificaciones.

#### Scenario: Avisos de una misma tarea
- **WHEN** se programa una tarea para el viernes a las 18:00 con recordatorios un día antes, una hora antes y al vencimiento
- **THEN** con la aplicación abierta se presentan tres avisos diferenciados el jueves a las 18:00 y el viernes a las 17:00 y a las 18:00, vinculados a la misma tarea

#### Scenario: Avisos al inicio
- **WHEN** se programa una actividad a las 14:00 con avisos una hora y diez minutos antes del inicio
- **THEN** los avisos corresponden a las 13:00 y a las 13:50 de esa fecha

### Requirement: Recuperación de avisos
El gestor SHALL recuperar al volver los avisos pendientes cuyo momento llegó con la aplicación cerrada, distinguiendo cada recordatorio y ocurrencia sin requerir correo ni notificaciones del dispositivo.

#### Scenario: Cierre y reapertura
- **WHEN** se cierra el gestor antes de las 8:00 y se vuelve a abrir a las 9:00 con un aviso pendiente de las 8:00 y otro previsto para las 10:00
- **THEN** se recupera una sola vez el aviso de las 8:00, incluso tras recargar, y el segundo permanece programado
