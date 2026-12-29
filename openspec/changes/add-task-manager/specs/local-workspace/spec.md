# Spec Delta

## Purpose

Permitir que el gestor se use en un único navegador antes de disponer de cuentas, con información clara sobre el alcance y los límites del guardado local.

## ADDED Requirements

### Requirement: Espacio local identificable
El gestor SHALL ofrecer un espacio local sin inicio de sesión ni dependencias de servicios remotos, indicando que el contenido pertenece a este navegador y no se aísla por usuario ni se sincroniza entre dispositivos.

#### Scenario: Primera apertura sin credenciales
- **WHEN** se abre el espacio local sin configuración de identidad, Supabase, temporizador o KMS
- **THEN** se puede acceder a Mi día y crear un proyecto, con el alcance del guardado visible y sin incorporar la tarjeta de demostración a los datos reales

### Requirement: Persistencia local
El gestor SHALL conservar los cambios confirmados del espacio local al recargar o reabrir el mismo origen en el mismo perfil mientras el navegador conserve sus datos.

#### Scenario: Reapertura
- **WHEN** se guardan un proyecto, una tarea con etiquetas y una checklist parcialmente completada y se vuelve a abrir el gestor
- **THEN** los datos, vínculos y estado coinciden con la última operación confirmada

#### Scenario: Escritura fallida
- **WHEN** el navegador impide completar una escritura
- **THEN** se explica el fallo, se conserva el último estado confirmado y se ofrece reintentar sin informar de un guardado inexistente

### Requirement: Separación de los datos de cuenta
El gestor SHALL mantener separados el espacio provisional y los datos privados de cuenta. La falta de sesión no autoriza acceder a datos remotos ni la subida automática de datos locales.

#### Scenario: Cambio de entorno
- **WHEN** se habilita el acceso por cuenta en un navegador con datos locales previos
- **THEN** el acceso privado exige autenticación y los datos locales no se atribuyen automáticamente a quien inicia sesión

### Requirement: Navegación accesible
La aplicación SHALL permitir recorrer las vistas disponibles, proyectos y secciones auxiliares con teclado, ratón o pantalla táctil, con foco visible e identificación textual de la selección.

#### Scenario: Uso en pantalla estrecha
- **WHEN** se navega desde Mi día a un proyecto y se vuelve al inicio desde un teléfono
- **THEN** se identifica la vista activa y se puede acceder a los controles esenciales sin depender de arrastrar ni distinguir colores
