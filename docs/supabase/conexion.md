# Conexión de FocusSuite A

En `/` se trabaja con IndexedDB sin autenticación. Desde «Espacio local» → «Abrir mi cuenta» se llega a `/login`. El inicio usa Supabase SSR, PKCE y los permisos openid, email y profile. El servidor intercambia el código en `/auth/callback`. Una cuenta autorizada entra en `/cuenta#mi-dia`. El tablero privado solo recibe datos después de validar la sesión y el rol. No hay importación ni sustitución de datos locales.

## Revisar antes de habilitar el acceso

1. En Cloud-IAM abre el realm `focussuite`, Clients → focus-a → Settings. Comprueba Client authentication y Standard flow activados. Desactiva Implicit flow, Direct access grants y Service accounts si se ha aprobado el cambio. El único Valid redirect URI es `https://dqjvvygrcjnnwahjfkhg.supabase.co/auth/v1/callback`.
2. En Advanced → Authentication flow overrides, comprueba que Browser Flow esté vacío. En Authentication → Flows comprueba que el flujo Browser vinculado sea **FocusSuite Browser 2FA Recovery**. Revisa el alta obligatoria de OTP para quien aún no lo tenga. Si difiere, detén la habilitación y evalúa el impacto en B antes de cambiar el realm.
3. En Supabase A → Authentication → Sign In / Providers → Keycloak revisa el ID `focus-a` y el issuer `https://lemur-9.cloud-iam.com/auth/realms/focussuite`. El secreto procede de Credentials de focus-a y solo se configura en el proveedor. Mantén Allow new users to sign up activo y Anonymous Sign-Ins desactivado.
4. En Authentication → URL Configuration comprueba Site URL `https://focus-suite-gilt.vercel.app`. Las tres Redirect URLs son
   - `https://focus-suite-gilt.vercel.app/auth/callback`
   - `http://localhost:3210/auth/callback`
   - `http://127.0.0.1:3210/auth/callback`
5. En Vercel → Settings → Environment Variables revisa en Production y Preview que NEXT_PUBLIC_SUPABASE_URL sea `https://dqjvvygrcjnnwahjfkhg.supabase.co` y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY corresponda a la clave publicable del mismo proyecto. El administrador debe comparar los valores en privado. Las URL de Preview quedan fuera de la lista autorizada.
6. En desarrollo ejecuta `npm run dev -- --hostname 127.0.0.1 --port 3210` y abre `http://127.0.0.1:3210/login`. Mantén el mismo navegador y origen hasta completar el flujo. Entra con Keycloak y completa Microsoft Authenticator allí. «Acceso pendiente» indica que falta verificar el rol o renovar la sesión.

## Aprovisionamiento manual por un administrador autorizado

1. En Supabase A → Authentication → Users abre el usuario creado. Copia su UUID de A. En SQL Editor → New query consulta solo esa cuenta.

```sql
select u.id, u.email_confirmed_at, i.provider, i.provider_id as keycloak_sub,
       u.raw_app_meta_data ->> 'focus_suite_role' as rol
from auth.users u join auth.identities i on i.user_id = u.id
where u.id = '00000000-0000-0000-0000-000000000000';
```

2. En Keycloak → focussuite → Users → usuario → Details compara ID con keycloak_sub, correo y Email verified. En Role mapping revisa los roles efectivos, incluidos los heredados. Si falta un rol autorizado, hay discrepancias o identidades adicionales, detén el alta. Nunca deduzcas admin del correo o de permisos de consola.
3. Tras aprobar la asignación, desde una terminal PowerShell 7 de administración de confianza en la raíz de A, sustituye los dos identificadores y elige explícitamente el rol verificado. Usa una clave secreta del proyecto A en la entrada oculta. No la guardes en el repositorio, el navegador, Vercel ni el historial.

```powershell
try {
  $env:SUPABASE_SECRET_KEY = Read-Host "Clave secreta de A" -MaskInput
  node scripts/role.mjs UUID_DE_A SUB_DE_KEYCLOAK usuario
} finally {
  Remove-Item Env:SUPABASE_SECRET_KEY -ErrorAction SilentlyContinue
}
```

4. La herramienta utiliza la [API administrativa de Supabase](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid). Admite usuario, admin o revocar. Registra el cambio en la bitácora administrativa sin secretos. En A pulsa «Cerrar sesión» y vuelve a entrar. Comprueba Mi día, crea un proyecto de prueba, recarga y confirma que se conserva. Con una segunda cuenta verifica el aislamiento, incluso si es admin.
5. **Solo tras comprobar el acceso completo y con aprobación**, en Authentication → Sign In / Providers → Email desactiva Enable Email provider y guarda. Confirma que solo Keycloak quede habilitado y conserva el registro federado. Vuelve a probar en una ventana privada nueva.

El servidor valida getUser y getClaims, el método OAuth, el correo confirmado y app_metadata del usuario y del JWT. RLS exige provider keycloak, focus_suite_role usuario o admin y propiedad de los datos. Nunca se usa user_metadata para autorizar. RLS por sí sola no comprueba el método de acceso ni consulta cambios posteriores a la emisión del JWT. Ante una baja, revoca el rol y las sesiones correspondientes. Un JWT ya emitido puede seguir siendo válido directamente ante la API hasta caducar.

Hasta automatizar la sincronización, el administrador debe repetir la comprobación ante cada alta, cambio o baja. Una futura sincronización de servidor deberá conciliar los roles efectivos de Keycloak por (issuer, sub), auditar cambios, retirar permisos ausentes y rechazar identidades ambiguas. OpenLDAP podrá suministrar grupos a Keycloak. Cada aplicación conserva su propio UUID.

## Pruebas manuales y cierre

- Usa una sesión privada nueva para cada caso. Prueba primero un OTP erróneo y confirma que no hay acceso. Luego prueba uno correcto. Con otro usuario autorizado sin TOTP exige enrolamiento por QR y verificación antes del acceso. Con una cuenta sin rol confirma «Acceso pendiente». Prueba Try another way y un código de recuperación de un solo uso solo cuando el titular acepte consumirlo. No captures códigos, enlaces de retorno ni el QR.
- En producción abre [A](https://focus-suite-gilt.vercel.app/login), completa MFA y comprueba Mi día. En otra pestaña de la misma ventana abre [B](https://timer-focus-ashy.vercel.app), pulsa Entrar con Keycloak si hace falta y comprueba que el temporizador funcione sin repetir credenciales. Cierra todas las ventanas privadas y repite desde B hacia A.
- «Cerrar sesión» usa [scope local](https://supabase.com/docs/reference/javascript/auth-signout) en A. Comprueba que volver atrás, recargar o abrir otra pestaña de A no revele datos. B debe seguir funcionando. Volver a entrar puede aprovechar el SSO. Para finalizar la sesión del realm usa la consola de cuenta de Keycloak y cierra también las sesiones locales de A y B. Terminar SSO no garantiza invalidar de inmediato las sesiones independientes de Supabase.
- Anota entorno, fecha, dirección del recorrido y resultado, sin datos personales. El ensayo local `psql -X -f tests/sql/account.sql` requiere un PostgreSQL desechable y vacío. Simula auth.uid y auth.jwt. Nunca lo ejecutes en Supabase.

Las escrituras de tareas y etiquetas siguen en solicitudes separadas. Ante un fallo parcial, recarga y revisa antes de repetir. La [guía oficial de Keycloak en Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-keycloak) describe el retorno del proveedor.
