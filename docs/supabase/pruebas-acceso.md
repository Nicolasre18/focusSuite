# Pruebas de acceso y persistencia

## 28 de diciembre de 2026 · A local y B en Vercel

- Entorno de prueba de A en http://127.0.0.1:3210 con Supabase remoto. El acceso pasó de pendiente a Mi día al verificar la identidad, asignar usuario y renovar la sesión.
- En una ventana privada de Chrome se creó el proyecto «Prueba Supabase 28-12» con la tarea «Comprobar persistencia en Mi día». Se añadió a Mi día y se recargó. Se cambió de Pendiente a En curso y se volvió a recargar. La sesión, el proyecto, la selección y el estado se conservaron.
- Una lectura de projects y tasks en Supabase A filtrada por propietario y tarea devolvió una sola fila, con estado En curso, selected_day 2026-12-28 y ambas marcas de archivo desactivadas.
- En otra pestaña de la misma ventana se abrió https://timer-focus-ashy.vercel.app y se pulsó Entrar con Keycloak. El primer intento A → B volvió a pedir credenciales. El cliente focus-b no envió prompt ni max_age. El realm mostraba una sesión de focus-a. En el flujo Browser vinculado se observó Cookie en Alternative y forms en Required al mismo nivel.
- La URL de producción de A respondió HTTP 404 en /login. La prueba local no cubre el despliegue de A.

Para validar la corrección, partir de una ventana privada nueva por sentido. Comprobar MFA en el primer ingreso, acceso al segundo sistema sin repetir credenciales, funcionamiento del temporizador y de Mi día, y persistencia de la otra sesión al salir de A. No registrar secretos, enlaces de retorno ni datos personales.
