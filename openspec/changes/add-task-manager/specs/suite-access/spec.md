# Spec Delta

## Purpose

Permitir que una persona autorizada use el gestor y el temporizador con una misma sesión de identidad y cuentas locales independientes.

## ADDED Requirements

### Requirement: Acceso exclusivo por Keycloak
Para el espacio de cuenta, el Sistema A SHALL aceptar únicamente la autenticación delegada a Keycloak y exigir una sesión válida para leer o cambiar datos privados. El espacio provisional del navegador es independiente y no otorga permisos sobre la cuenta.

#### Scenario: Entrada al tablero sin sesión
- **WHEN** una persona abre un tablero privado de cuenta sin sesión válida
- **THEN** se ofrece «Entrar con Keycloak» sin mostrar información privada ni formularios locales de contraseña

#### Scenario: Sesión caducada o cerrada
- **WHEN** llega una operación de escritura tras caducar o cerrar la sesión local de A
- **THEN** se rechaza sin modificar datos y se permite volver a autenticarse

#### Scenario: Fallo de autenticación
- **WHEN** falla el retorno de Keycloak o se cancela el acceso
- **THEN** A permite reintentar sin mostrar tokens ni habilitar un método alternativo de contraseña

#### Scenario: Acceso privado desde un perfil con datos locales
- **WHEN** existe un proyecto local y alguien intenta acceder sin sesión a la versión privada del gestor
- **THEN** se exige Keycloak sin mostrar datos de cuenta ni utilizar el proyecto local como autorización

### Requirement: Identidad federada y roles
El Sistema A SHALL admitir identidades autorizadas de Keycloak con rol usuario o admin y mantener una única cuenta local por identidad federada.

#### Scenario: Usuario del directorio
- **WHEN** una persona autorizada desde un grupo de OpenLDAP vuelve a entrar con la misma identidad
- **THEN** encuentra su misma cuenta y conserva sus proyectos

#### Scenario: Identidad sin permiso
- **WHEN** una identidad autenticada carece de ambos roles
- **THEN** se deniegan el tablero y las operaciones sobre proyectos y tareas

### Requirement: Segundo factor y sesión compartida
El acceso a la suite SHALL exigir segundo factor en cada nuevo inicio de sesión de Keycloak y aprovechar la sesión vigente para acceder a B.

#### Scenario: Primer acceso
- **WHEN** una persona sin segundo factor configurado inicia sesión por primera vez
- **THEN** Keycloak solicita el enrolamiento TOTP mediante QR y la validación del código antes del acceso

#### Scenario: Código inválido
- **WHEN** el código introducido para una nueva sesión es inválido
- **THEN** no se concede acceso a A

#### Scenario: Recuperación de acceso
- **WHEN** una persona pierde el dispositivo y presenta un código de recuperación válido de Keycloak
- **THEN** puede completar la recuperación sin usar una contraseña local de A

#### Scenario: Paso de A a B
- **WHEN** una persona autorizada abre B tras autenticarse en A y conserva la sesión de Keycloak
- **THEN** puede entrar a B sin repetir contraseña ni OTP y cada aplicación mantiene su propia sesión local
