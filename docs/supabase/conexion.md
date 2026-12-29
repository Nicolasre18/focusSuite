# Conexión de FocusSuite A

La ruta `/` conserva IndexedDB. Abre «Espacio local» y pulsa «Abrir mi cuenta» para ir a `/cuenta`. Esta ruta usa la clave publicable y la sesión Supabase de A en cookies. No importa los datos del navegador. Las escrituras pasan por el servidor con los permisos del usuario y las políticas RLS de la base.

## Configuración para desarrollo

1. En el mismo realm de Keycloak que B, crea un cliente independiente de tipo OpenID Connect con ID `focus-suite-tasks`. Activa Client authentication y Standard flow. Desactiva Implicit flow, Direct access grants y Service accounts. En Valid redirect URIs registra únicamente `https://dqjvvygrcjnnwahjfkhg.supabase.co/auth/v1/callback` para este proyecto.
2. En Realm settings → OpenID Endpoint Configuration copia el campo issuer. Debe ser una URL HTTPS alcanzable desde Supabase. Copia el Client Secret de Credentials al proveedor Keycloak del panel de Supabase. No lo pongas en el frontend.
3. En Supabase → Authentication → Providers → Keycloak habilita el proveedor con ese Client ID, Client Secret e issuer. Usa el flujo OIDC con los scopes openid, email y profile. Asegura que el correo sea único y esté verificado. Para la configuración final desactiva el acceso por contraseña, anónimo y otros proveedores de A. Permite el primer acceso federado de los usuarios autorizados.
4. En Authentication → URL Configuration usa `http://127.0.0.1:3210` como Site URL y registra `http://127.0.0.1:3210/auth/callback` como retorno previsto para PKCE. Usa el mismo origen en el navegador.
5. Autoriza los grupos de usuario y admin en Keycloak. Si usas LDAP, configura la federación de lectura y los mapeos en el realm compartido. Comprueba el flujo Browser con OTP obligatorio, Configure OTP para la primera sesión y recuperación. Evita cambiar el flujo compartido de B sin coordinarlo.

## Roles

La política solo acepta `app_metadata.provider = keycloak` y `app_metadata.focus_suite_role` igual a `usuario` o `admin`. El rol de Keycloak no se copia automáticamente a esos metadatos. Tras el primer acceso, un administrador de confianza debe comprobar la identidad y el rol y asignarlo en Supabase Auth usando la API administrativa del servidor. En producción sincroniza altas y bajas desde una fuente de confianza. No uses user_metadata para autorizar. Renueva la sesión después de cambiar el rol.

Para comprobar la cuenta desde SQL Editor, sustituye el UUID por el de Authentication → Users de A.

```sql
select id, raw_app_meta_data ->> 'provider' as proveedor,
       raw_app_meta_data ->> 'focus_suite_role' as rol
from auth.users
where id = '00000000-0000-0000-0000-000000000000';
```

## Límites actuales

El adaptador usa las sesiones existentes de A. El inicio, el intercambio del código PKCE en la ruta prevista, el cierre de sesión y la provisión de roles requieren configurar y aprobar la autenticación. La sesión de B no sustituye la cookie de A. Las tareas y sus vínculos de etiquetas se guardan en solicitudes separadas. Si hay un fallo parcial, revisa los cambios antes de repetirlos. Falta validar con dos cuentas reales.

[Proveedor Keycloak](https://supabase.com/docs/guides/auth/social-sign-in/auth-keycloak) · [Redirecciones](https://supabase.com/docs/guides/auth/redirect-urls) · [Roles y RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
