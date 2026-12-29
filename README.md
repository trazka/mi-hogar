# Mi Hogar

Aplicación en español para organizar despensa, compras y mantenimientos. Incluye listas iniciales para Mazatlán, Sinaloa.

Sirve index.html desde la raíz de un sitio estático. Los cambios se guardan en el navegador mediante localStorage y no se transfieren entre dominios.

## Nuestro hogar

El sitio principal usa un Worker y D1 en Sites. GitHub Pages sirve la aplicación local y enlaza al sitio familiar. Las dos direcciones tienen almacenamiento separado. El código de servidor y la tabla se conservan en backend para referencia.

El primer teléfono crea el hogar desde sus listas. El segundo introduce su nombre y un código de un solo uso que caduca en 24 horas. Cada instalación conserva un identificador secreto en el navegador. No hay recuperación mediante correo. No borres el almacenamiento del sitio ni compartas el código públicamente.

Con la app abierta, se consulta la versión del hogar cada cinco segundos. El servidor acepta cambios sobre la versión vigente. Las modificaciones simultáneas de registros distintos se combinan por identificador. Las discrepancias sobre el mismo registro requieren elegir una versión. La actividad conserva los últimos 80 envíos y puede agrupar acciones. Espera a ver Sincronizado antes de cerrar. Desvincular un teléfono impide nuevas consultas y conserva los datos locales que ya descargó.
