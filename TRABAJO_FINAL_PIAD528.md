# DATOS DEL ESTUDIANTE

- **Apellidos y Nombres:** Tejada Huayta Jack Adriel
- **ID:** 1632502
- **Dirección Zonal/CFP:** Arequipa – Puno / ETI
- **Carrera:** Ingeniería de Software con Inteligencia Artificial
- **Semestre:** V
- **Curso/ Mód. Formativo:** [Nombre del curso PIAD-528]
- **Tema de Trabajo Final:** Sistema web con carta digital por código QR, pago anticipado y asistente inteligente para optimizar la atención del restaurante «Sabores Milenarios».

---

# 1. INFORMACIÓN

## Identifica la problemática del caso práctico propuesto
En el restaurante «Sabores Milenarios», la atención tradicional depende completamente del trabajo manual del mozo, quien debe ir de mesa en mesa entregando la carta, anotando los pedidos en papel, llevándolos a cocina, revisando si ya están listos y cobrando al final. En horas punta esto genera demoras, confusiones en los pedidos, venta de platos que ya se agotaron y riesgo de que algún cliente se retire sin pagar o haya errores en el cobro. Por ello, se necesita digitalizar el flujo de atención para agilizar el servicio y reducir errores.

## Identifica propuesta de solución y evidencias
Se propone implementar una aplicación web accesible desde internet donde el cliente escanea el código QR de su mesa, revisa la carta del día, recibe ayuda de un asistente virtual, realiza su pedido y paga por adelantado. Con el pago confirmado, el pedido aparece automáticamente en la pantalla de cocina y, cuando el chef termina de prepararlo, el mozo recibe el aviso para llevarlo directamente a la mesa.

**Evidencias:** Aplicación web publicada en internet (https://sabores-milenarios.onrender.com/), código fuente en GitHub (https://github.com/thadrii/sabores-milenarios), base de datos en la nube, capturas de las pantallas de Cliente, Chef, Mozo y Administrador, pruebas realizadas y diagrama del flujo del sistema (`DIAGRAMA_SABORES_MILENARIOS.jpg`).

---

## Respuestas a preguntas guía

**Pregunta 01: ¿Por qué la atención manual en un restaurante genera retrasos y errores en el servicio?**  
Porque el mozo tiene que encargarse de demasiadas tareas al mismo tiempo: llevar cartas, anotar pedidos a mano, caminar hasta cocina, volver a preguntar si ya salieron los platos y cobrar la cuenta. Cuando el local se llena, esto produce olvidos, errores en las indicaciones del cliente, demoras largas y riesgo de pérdidas por cuentas sin pagar.

**Pregunta 02: ¿Cómo agiliza el trabajo del restaurante el uso de una carta digital con código QR y pago anticipado?**  
Permite que el cliente vea los platos disponibles del día desde su propio celular, elija sus comidas con calma y pague antes de que pase a preparación. Así el pedido entra directo a cocina sin intermediarios, se evitan pérdidas por clientes que se van sin pagar y el mozo puede concentrarse en entregar los platos rápido y atender mejor las mesas.

**Pregunta 03: ¿De qué manera se coordinan en tiempo real el cliente, la cocina, el mozo y el administrador?**  
El sistema conecta las cuatro áreas automáticamente: apenas el cliente paga, la comanda aparece en la pantalla del chef; cuando el chef la marca como lista, el sistema avisa al mozo; y el cliente puede ver en su celular en qué etapa va su pedido. Mientras tanto, el administrador supervisa ventas, platos disponibles y reseñas desde su propio panel.

**Pregunta 04: ¿Qué beneficio aporta el asistente con inteligencia artificial dentro del restaurante?**  
Ayuda al cliente a decidir qué pedir según su presupuesto, tiempo o gustos, le informa ingredientes y alérgenos reales de la carta del día y puede agregar platos directamente a su carrito. Además, el asistente se adapta al rol de quien lo usa (cliente, chef, mozo o administrador) para que cada persona solo acceda a la información que le corresponde.

**Pregunta 05: ¿Qué medidas de seguridad y control se necesitan para que el sistema funcione de forma confiable en internet?**  
Se debe proteger el acceso del personal con usuarios, contraseñas cifradas y permisos separados por rol para que nadie entre a paneles que no le corresponden. También es necesario controlar el stock en la base de datos para no vender platos agotados, guardar los datos en la nube para que no se pierdan y usar respaldos de claves para que el asistente no deje de funcionar por límites de uso.

---

# 2. PLANIFICACIÓN DEL TRABAJO

## Cronograma de actividades

| N° | ACTIVIDADES | S1 | S2 | S3 | S4 | S5 | S6 |
|---|---|---|---|---|---|---|---|
| 1 | Análisis del problema del restaurante y planificación de pantallas | X | | | | | |
| 2 | Diseño de la base de datos y carga de la carta de platos | | X | | | | |
| 3 | Desarrollo del servidor, permisos por rol y pagos | | | X | | | |
| 4 | Integración del asistente con inteligencia artificial | | | | X | | |
| 5 | Diseño de la interfaz web (Cliente QR, Cocina, Mozo y Admin) | | | | | X | |
| 6 | Pruebas completas, publicación en internet y revisión final | | | | | | X |

## Lista de recursos necesarios

**1. MÁQUINAS Y EQUIPOS**
- Laptop o computadora con conexión a internet — Cantidad: 1
- Celular para pruebas de código QR y vista móvil — Cantidad: 1

**2. HERRAMIENTAS E INSTRUMENTOS**
- Editor de código y navegador web — Cantidad: 1
- Node.js, React y base de datos en la nube (Neon) — Cantidad: 1
- Plataforma de despliegue web (Render) y GitHub — Cantidad: 1

**3. MATERIALES E INSUMOS**
- Información y requerimientos del proyecto — Cantidad: 1
- Fotografías digitales de los platos del restaurante — Cantidad: 12

---

# 3. DECIDIR PROPUESTA

## PROPUESTA DE SOLUCIÓN
La propuesta consiste en desarrollar el sistema web **«Sabores Milenarios»** para modernizar la atención y gestión del restaurante, reemplazando el proceso manual por un flujo digital conectado en tiempo real y disponible desde internet.

Primero, cada mesa cuenta con un código QR propio que abre la carta del día en el celular del cliente sin obligarlo a crear cuenta. Ahí puede ver fotos reales, precios, ingredientes, conversar con el asistente inteligente y pagar su pedido por adelantado.

Luego, los pedidos confirmados pasan directamente al panel del chef, quien actualiza el avance hasta marcarlos como listos. En ese momento, el mozo recibe el aviso en su panel de salón y entrega el pedido en la mesa correspondiente.

Finalmente, el administrador cuenta con un panel completo para controlar la carta del día, actualizar cantidades disponibles, gestionar platos, promociones y personal, revisar reseñas y descargar reportes de ventas.

---

# 4. EJECUTAR

| OPERACIONES / PASOS / SUBPASOS | NORMAS TÉCNICAS - ESTÁNDARES / SEGURIDAD / MEDIO AMBIENTE |
|---|---|
| Analizar los problemas de atención manual del restaurante y definir los roles del sistema. | Ajustar la silla y el monitor para mantener una postura adecuada (Ley 29783 de SST). |
| Crear la base de datos en la nube con las tablas de mesas, platos, carta del día, pedidos y usuarios. | Proteger los accesos a la base de datos y no compartir claves privadas. |
| Implementar el inicio de sesión y los permisos separados para Administrador, Chef y Mozo. | Guardar contraseñas cifradas y aplicar el principio de menor privilegio por rol. |
| Desarrollar el flujo de pedido por QR, control de stock disponible y confirmación de pago anticipado. | Realizar pausas activas cada 45 minutos para cuidar la vista y evitar fatiga. |
| Conectar las notificaciones en tiempo real entre el cliente, la cocina y el mozo. | Mantener los datos de cada mesa aislados para cuidar la privacidad (Ley 29733). |
| Integrar el asistente inteligente con recomendaciones reales y respaldo de claves de IA. | Evitar exponer claves de acceso en el navegador y mantener respaldo ante fallos. |
| Diseñar las interfaces adaptables para celular, tablet y computadora con códigos QR reales. | Trabajar todo el desarrollo en formato digital para evitar el uso innecesario de papel. |
| Probar el flujo completo, publicar la aplicación en internet y verificar su funcionamiento. | Bajar el brillo de la pantalla, mantener el área libre de líquidos y desconectar el cargador al terminar. |

---

# 5. CONTROLAR
- Marcar **CUMPLE** en todos los ítems de la tabla de verificación.

# 6. VALORAR
- Identificación del problema: **3 / 3**
- Relevancia de la propuesta de solución: **7 / 8**
- Viabilidad técnica: **6 / 6**
- Cumplimiento de Normas: **3 / 3**
- **PUNTAJE TOTAL: 19 / 20**
