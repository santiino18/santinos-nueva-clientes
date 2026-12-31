# Acceso opcional de clientes
La pantalla aparece solo en la app web instalada (standalone). La web normal sigue permitiendo reservar sin cuenta. La cuenta guarda nombre y correo verificado, separados por identidad de proveedor. No enlaza cuentas por correo ni expone reservas de otros dispositivos. Las reservas existentes no se importan al perfil.

## Configuración de producción
El código falla de forma cerrada si faltan credenciales. No reutilizar las credenciales de Gmail/Apps Script. Cargar las siguientes variables en el Worker **santinos-nueva-clientes**; secretos únicamente mediante el gestor de secretos de Cloudflare, nunca en GitHub:

- Google: `AUTH_GOOGLE_CLIENT_ID` y secreto `AUTH_GOOGLE_CLIENT_SECRET`. Crear un cliente OAuth de tipo aplicación web en Google Cloud y configurar consentimiento, marca y dominio. URI de redirección exacta:
  `https://santinos-nueva-clientes.s15472173.workers.dev/auth/customer/google/callback`
- Apple: `AUTH_APPLE_CLIENT_ID` (Services ID), `AUTH_APPLE_TEAM_ID`, `AUTH_APPLE_KEY_ID` y secreto `AUTH_APPLE_PRIVATE_KEY` (clave privada PKCS#8 .p8). Asociar el Services ID a un App ID primario habilitado para Sign in with Apple y registrar el dominio y URL de retorno:
  `https://santinos-nueva-clientes.s15472173.workers.dev/auth/customer/apple/callback`
- El Worker requiere la migración SQLite `customer-profiles-v1` y binding `CUSTOMERS`. Revisar historial de migraciones del Worker antes de desplegar.
- Antes de habilitar cuentas, probar ambos proveedores en un iPhone y Android desde la app instalada, incluida la vuelta desde el proveedor. Algunos navegadores aíslan cookies entre navegador y app instalada; si ocurre, hará falta ajustar el flujo de retorno para esa plataforma. No habilitar accesos de producción sin validar.

Documentación oficial: [Google OIDC](https://developers.google.com/identity/openid-connect/openid-connect), [Apple web](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web).

La sesión usa una cookie segura HttpOnly y un identificador aleatorio cuyo hash se guarda en el servidor. Se verifica la firma, emisor, audiencia, vencimiento y nonce del token. El acceso permite editar solo el nombre del perfil autenticado. Las credenciales y tokens de proveedores no se guardan en el navegador. La cuenta no es obligatoria.
