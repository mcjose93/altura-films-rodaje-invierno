# Altura Films · Rodajes de invierno

Landing con los packs de video y foto de una productora audiovisual para la temporada de invierno 2027. Muestra los packs con precio y ventana de rodaje y junta las consultas con los datos necesarios para cotizar.

- **Previsualización:** https://mcjose93.github.io/altura-films-rodaje-invierno/
- **Panel de la productora (demo):** misma URL con `#panel`

Demo de una sola sesión, con datos sintéticos guardados en este navegador. Sin cuentas, sin backend y sin servicios externos de cobro, mensajería, mapas ni IA.

## Stack

React 19 · Tailwind CSS 4 · Vite · localStorage · Vitest. Se publica en GitHub Pages con GitHub Actions: cada push a `main` corre las pruebas, construye y publica.

## Correr en local

```bash
npm install
npm run dev     # entorno de desarrollo
npm test        # pruebas de dominio
npm run build   # build de producción en dist/
```

## Pantallas

1. **Landing:** portada, packs con «Quiero mi pack», cómo funciona en tres pasos, ventana de rodaje con calendario visual (abril a junio, domingos tachados, generado desde la misma configuración que valida las fechas), formulario de consulta y cierre. Las ilustraciones son SVG propios, sin fotos.
2. **Consulta en tres pasos:**
   - Formulario con borrador: id temporal, versión de precios y fecha de actualización. No consume numeración.
   - Revisión: resumen de los datos, Volver (conserva el borrador) y Confirmar (revalida y guarda una sola vez).
   - Resumen: pack, extra, fecha, precio estimado, código y «Hacer otra consulta».
3. **Panel (`#panel`), en pestañas (Consultas, Propuestas, Precios, Historial, Conciliación y Copias):**
   - Indicadores y filtro por pack.
   - Propuestas de cambio de fecha con decisión de otro actor y ajustes vinculados.
   - Precios de lista.
   - Historial de comandos y eventos.
   - Conciliación, exportación CSV y copias de seguridad.

## Catálogo (precios de ejemplo, ARS)

| Ítem | Detalle | Precio |
|---|---|---|
| Reel de temporada | Media jornada de 4 h, 3 reels verticales de hasta 30 s | $ 450.000 |
| Pack alojamiento | Jornada de 8 h, video de 90 s, 4 reels, 25 fotos editadas | $ 1.100.000 |
| Pack gastronomía | Media jornada de 4 h, 2 reels, 15 fotos de producto | $ 520.000 |
| Extra: dron | Toma aérea | $ 180.000 |
| Fotos adicionales | Bloque de 10 (solo informativo) | $ 90.000 |

- Ventana de rodaje: del 1 de abril al 15 de junio de 2027, de lunes a sábado. Límites inclusivos.
- Hasta 3 rodajes por semana: dato solo informativo, no se descuenta.

## Modelo

### Entidades e ids

| Entidad | Id | Relaciones |
|---|---|---|
| Consulta | `cons-<idComando>` + código `C-NNN` | — |
| Propuesta | `prop-<idComando>` | `registro` → Consulta |
| Ajuste | `aj-<idComando>` | `consultaId` → Consulta, `propuestaId` → Propuesta |
| Comando | id de operación (`op-…`, `cmd-…`) | — |
| Evento | `ev-<idComando>-<n>` | `comando` → Comando |
| Precios | `version` numérica | — |

### Transiciones válidas

| Entidad | De | A | Comando | Condición |
|---|---|---|---|---|
| Consulta | — | Nueva | `CREAR_CONSULTA` | Datos válidos, fecha en ventana y no domingo, precio aceptado igual al vigente |
| Propuesta | — | pendiente | `CREAR_PROPUESTA` | Consulta existente, fecha válida, motivo, sin otra pendiente |
| Propuesta | pendiente | aprobada / rechazada | `DECIDIR_PROPUESTA` | Decisor distinto del creador, versión de partida vigente |
| Ajuste | — | aplicado | (al aprobar) | Se crea junto con la aprobación |
| Precios | versión n | versión n+1 | `ACTUALIZAR_PRECIO` | Entero mayor que cero y distinto del vigente |

La consulta queda en «Nueva»: su estado no cambia desde esta página.

### Reglas que nunca se rompen

- Ninguna fecha confirmada cae fuera de la ventana ni en domingo.
- El precio de una consulta confirmada no cambia nunca.
- Los códigos son correlativos y se derivan de las consultas guardadas. No hay contador aparte.
- Un id de comando produce un único efecto. El mismo id con otros datos se rechaza.
- Una operación con revisión esperada distinta de la vigente no escribe nada.
- Las correcciones crean ajustes vinculados y no reescriben la consulta original.
- No se borra físicamente ningún registro confirmado o referenciado.

### Dato editable, cálculo derivado e instantánea

- **Editable:** campos del borrador, precios de lista vigentes.
- **Derivado (no se guarda):**
  - precio estimado del formulario
  - código siguiente
  - fecha vigente (fecha original más ajustes)
  - indicadores y totales de conciliación
- **Instantánea histórica:**
  - `precioCongelado` de cada consulta, con su versión de precios
  - datos y resultado de cada comando
  - estados anterior y nuevo de cada evento

## Persistencia

- Una sola clave propia: `altura-films:estado`.
- Contenido: instantánea versionada con `schemaVersion: 2`, `revision`, precios, consultas, propuestas, ajustes, eventos y comandos.

**Al confirmar:**
1. Se relee la copia guardada para detectar cambios hechos en otra pestaña.
2. Se valida el comando contra el estado vigente.
3. Se persiste una vez.
4. Recién después se muestra éxito.

**Si `setItem` falla:** el estado anterior, el borrador y el id de operación quedan intactos. Reintentar aplica una sola operación.

**Al cargar:**
- **v1:** se migra a v2. Se agregan `revision: 1`, eventos y comandos vacíos, y se conservan ids, cantidades y precios. La migración se valida completa antes de reemplazar la copia.
- **Copia desconocida, truncada, con ids duplicados o con referencias inexistentes:** se rechaza sin restauración parcial y sin reseed automático. El panel ofrece restaurar o descartar, siempre con confirmación.

localStorage no garantiza exclusión entre computadoras ni entre navegadores. Los perfiles de prueba no son autenticación.

## Semilla

**Consultas:**
- C-001: Cabañas Lenga Alta, Pack alojamiento.
- C-002: Fogón del Cerro, Pack gastronomía con dron.

La próxima consulta recibe el código C-003.

**Comandos (6, con ids distintos):**
- 5 aplicados, con revisiones consecutivas del 1 al 5 y un evento cada uno.
- 1 rechazado sin evento: una fecha en domingo.

Los aplicados explican el estado inicial y no se vuelven a ejecutar al cargar.

**Propuestas (2):**
- prop-s1: pendiente, sobre C-001.
- prop-s2: rechazada, sobre C-002.

Las crea `demo:productora` y la decisión la toma `demo:revisora`.

## Pruebas

`src/dominio/dominio.test.js` usa un reloj fijo y datos sintéticos:

- Un domingo dentro de temporada se rechaza sin tocar el estado.
- Una consulta válida conserva su precio después de cambiar el valor del pack. Un precio aceptado viejo se rechaza.
- Los límites de la ventana son inclusivos y la numeración es correlativa.
- El mismo id con los mismos datos produce un efecto. Con otros datos, se rechaza sin escrituras.
- Una revisión desactualizada da conflicto y no escribe.
- Un fallo real del adaptador de guardado conserva el estado. Reintentar guarda una sola vez.
- La migración v1 a v2 conserva ids, cantidades y precios.
- Una copia truncada, con ids duplicados o con referencia inexistente deja intacto el estado previo.
- La semilla tiene la forma pedida.
- El creador de una propuesta no puede decidirla. La aprobación crea un ajuste vinculado.
- El calendario visual coincide día por día con la validación de fechas.
- Sin datos, los indicadores no muestran 0. Registros, eventos y CSV concilian.

## Qué está simulado

- **Envío de la consulta:** no sale ningún email ni mensaje. El texto «Te escribimos a…» del resumen es de demo. La consulta solo se guarda en este navegador.
- **Cobro, WhatsApp, mapas e IA:** no existen ni están conectados. El precio es una estimación.
- **Perfiles del panel:** «Productora» y «Revisora» son actores de prueba locales. No son cuentas ni permisos reales.
- **Fallo de guardado:** el interruptor «Simular fallo de guardado» del panel hace que `setItem` falle a propósito, para probar que el estado y el borrador se conservan.
- **Datos:** todos son sintéticos (dominio `ejemplo.test`) y viven solo en este navegador.

## Cómo reiniciar los datos de ejemplo

Los datos están en `localStorage`, en la clave `altura-films:estado`. Para volver a la semilla original (C-001 y C-002, 6 comandos y 2 propuestas):

1. Abrí las herramientas del navegador (F12) y andá a **Application → Local Storage** (en Safari, **Almacenamiento**).
2. Borrá la clave `altura-films:estado`. También sirve ejecutar en la consola: `localStorage.removeItem('altura-films:estado')`.
3. Recargá la página: la app vuelve a cargar los datos de ejemplo y la próxima consulta recibe otra vez el código C-003.

Si la copia guardada estuviera dañada, el panel ofrece «Descartar copia dañada», que carga la semilla con confirmación.

## Prueba manual sugerida

1. Tocá «Quiero mi pack» en Pack alojamiento, marcá dron y elegí un martes de abril. Revisá y confirmá: código C-003, $ 1.280.000.
2. Elegí un domingo o una fecha de julio: aparece el error y no deja avanzar.
3. Recargá la página: la consulta sigue en el panel.
4. En el panel, activá «Simular fallo de guardado» y enviá otra consulta: aparece el error y lo escrito se conserva. Desactivalo y reintentá: se guarda una sola vez.
5. Cambiá el precio del Pack alojamiento: C-003 conserva $ 1.280.000.
6. Intentá aprobar prop-s1 como Productora: se rechaza. Cambiá a Revisora y aprobala: aparece el ajuste vinculado.
7. Descargá la copia v1 de ejemplo y restaurala: se migra con confirmación.

## Decisiones y supuestos

- «Altura Films» es un alias provisional: el encargo pide usar el alias pero no lo indica.
- La ventana corresponde a 2027, porque la entrega es en enero de 2027.
- El panel de la productora es una vista de demo con actores sintéticos para cubrir trazabilidad, propuestas y conciliación.
- Las propuestas solo cambian la fecha. El precio confirmado no se corrige desde esta página.
- No hay cierres ni archivado, porque el encargo no los incluye para este proyecto.

- La paleta se aplica tal como la dio Kodarvia: el ámbar queda solo para botones de acción y el código de consulta.
- Al ir al panel y volver, la landing no se desmonta: el borrador de la consulta se conserva.

## Datos y privacidad

Todos los datos son sintéticos (dominio `ejemplo.test`). No se contacta al negocio real. Dudas de alcance: partners@kodarvia.com.
