# Spec Delta

## Purpose

Entregar al temporizador una solicitud de enfoque privada y evitar que un envío o reintento cambie la tarea o inicie un bloque involuntario.

## ADDED Requirements

### Requirement: Elegibilidad y duración
El Sistema A SHALL ofrecer «Enfocar» solo para tareas propias sin archivar en Pendiente o En curso dentro de proyectos activos. La duración inicial es 25 minutos y se puede cambiar a un entero entre 1 y 240.

#### Scenario: Selección de minutos
- **WHEN** la persona abre «Enfocar» para una tarea elegible
- **THEN** ve 25 minutos y puede confirmar una duración válida, incluidos 1 y 240

#### Scenario: Duración inválida
- **WHEN** se envía un valor vacío, fraccionario o fuera del intervalo
- **THEN** se solicita corregirlo sin enviar la solicitud

#### Scenario: Tarea no elegible al confirmar
- **WHEN** al enviar la tarea ya está hecha, está archivada, su proyecto está archivado o pertenece a otra persona
- **THEN** A rechaza la operación antes de contactar a C o B

### Requirement: Envío privado y autenticado
El Sistema A SHALL transmitir a B por HTTPS una solicitud cifrada según el contrato de FocusSuite, con identidad de servicio autorizada y clave de datos protegida por C. El título y el correo verificado deben proceder de los datos autorizados de A.

#### Scenario: Contenido de la solicitud
- **WHEN** se confirma una duración de 37 minutos
- **THEN** B recibe un mensaje protegido que permite recuperar título, correo verificado, duración de 37 minutos, identificador único de operación y fecha de emisión sin incluir descripción, prioridad ni fecha límite

#### Scenario: Identidad no verificada
- **WHEN** no se dispone de correo verificado de la cuenta
- **THEN** A rechaza el envío sin aceptar un destinatario proporcionado por el navegador

### Requirement: Confirmación en el temporizador
El Sistema A SHALL abrir la página de enfoque de B tras una recepción confirmada y conservar el estado de la tarea. El inicio del bloque requiere «Empezar» en B.

#### Scenario: Solicitud recibida
- **WHEN** B confirma con HTTP 201 el envío desde Pendiente
- **THEN** A abre /focus en B, la solicitud figura en «Desde Tareas» solo para su destinatario y la tarea sigue en Pendiente
- **AND** sin otro bloque en curso, el destinatario puede pulsar «Empezar» para iniciar una sola sesión con los minutos solicitados

#### Scenario: Existe otro bloque
- **WHEN** B tiene un bloque activo o pausado al recibir la solicitud
- **THEN** el bloque existente se conserva y la solicitud queda pendiente sin iniciar una segunda sesión

### Requirement: Reintentos y fallos
El Sistema A SHALL mantener el identificador de la misma operación en los reintentos, evitar envíos simultáneos por doble pulsación y comunicar los fallos sin revelar secretos ni modificar la tarea.

#### Scenario: Recepción previa
- **WHEN** se pierde la respuesta inicial y B devuelve HTTP 409 al reintentar la misma operación
- **THEN** A informa de que ya se recibió y permite consultar B sin volver a crear la solicitud ni afirmar que se inició un bloque

#### Scenario: Servicio no disponible o rechazo
- **WHEN** falla C, B no responde o rechaza la solicitud por formato, vigencia o permisos
- **THEN** A muestra un mensaje acorde al fallo, conserva la tarea y no indica un inicio exitoso ni intenta enviar datos en claro
