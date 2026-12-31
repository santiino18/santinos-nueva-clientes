# App web de clientes
Mejoras progresivas; la reserva y los pagos siguen dependiendo del servidor.

1. Detección del modo instalado en iOS y Android.
2. Navegación inferior en modo app.
3. Acceso directo a Inicio.
4. Acceso directo a Cortes.
5. Acceso directo a Turno.
6. Acceso directo a Ubicación.
7. Indicador de sección activa.
8. Atajos del manifiesto a turno, cortes y ubicación.
9. Botón de instalación nativa si el navegador lo ofrece.
10. Guía de instalación para iPhone/iPad.
11. Guía alternativa para otros navegadores.
12. Compartir mediante el sistema operativo.
13. Copiar enlace si compartir no está disponible.
14. Aviso de pérdida y recuperación de conexión.
15. Pantalla de reintento sin conexión.
16. Caché limitada a iconos y pantalla pública sin conexión.
17. Sin caché ni reenvío de datos de reservas, pagos o API.
18. Aviso de actualización con activación a elección.
19. Progreso de los datos de reserva y salto al próximo paso.
20. Navegación con flechas en horarios, enlace para saltar al formulario, controles táctiles y respeto de movimiento reducido.

El diseño contempla áreas seguras y oculta la navegación inferior con el teclado o durante el estado de pago. No se crean reservas ni cobros automáticamente. Los cambios de caché requieren incrementar VERSION en client-app.js.
