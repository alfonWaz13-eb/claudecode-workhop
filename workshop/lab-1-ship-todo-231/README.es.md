# Lab 1: Entrega TODO-231

[English version](README.md)

**Parte 3, Entrega una feature. 30 minutos. Insignia: Shipper.**

El bucle completo, una vez, en tu propio clon: conoce el proyecto, planifica, construye, revisa y entrega. El ticket es `docs/tickets/TODO-231.md`: un selector de tema claro/oscuro en la cabecera. Todo el mundo entrega.

## Qué necesitas

- `ops-dashboard` abierto en una sesión de Claude Code y las tres comprobaciones de "¿Estás en verde?" superadas (consulta `workshop/SETUP.md`, en inglés).
- El ticket es `docs/tickets/TODO-231.md`. El brief y la definición de terminado están en `docs/PRE-WORK.md` (en inglés) y los tienes también aquí abajo.

## Paso 1: explica este código. Resúmelo en dos frases

En `claude`:

```
Explica este código: qué hace, cómo se comunica el frontend con el backend, cómo funcionan las dos suites de tests y qué debería leer primero alguien que acaba de llegar al equipo.
```

Cuéntaselo en dos frases a la persona que tienes al lado. Si no puedes, haz otra pregunta a Claude.

## Paso 2: /init. Reduce CLAUDE.md a diez líneas y añade tu regla

```
/init
```

Lee lo que ha escrito. Será largo. Reduce `CLAUDE.md` a las diez líneas importantes (cómo ejecutar la app, cómo ejecutar los tests, la estructura y las convenciones). Después, añade a mano la regla que solo conoce una persona:

```
- Las dependencias de pom.xml están congeladas. Cualquier cambio necesita un ticket CHG.
```

Fíjate en cómo Claude la respeta en un paso posterior.

## Paso 3: modo plan. Dale el brief. Rechaza el plan una vez

Pulsa **Shift+Tab** hasta que la línea de estado indique el modo plan (Claude lee y propone, pero no cambia nada). **En Claude Desktop, elige Plan en el selector de modo.** Pega el brief:

```
Lee docs/tickets/TODO-231.md y planifica el cambio.

Objetivo: el selector de tema claro/oscuro que describe el ticket, con las dos suites de tests en verde.

Límites: solo frontend. Sin cambios en Java. Sin dependencias nuevas. Si el ticket y este chat no coinciden, manda el archivo del ticket.

Petición: indica todos los archivos que vas a tocar y por qué, escribe primero los tests y, antes de empezar, señala todo lo que el ticket deje sin decidir.
```

El plan volverá con una pregunta abierta: el tema por defecto. Rechaza el plan una vez, a propósito, y responde:

```
Oscuro por defecto. Ignora el ajuste del sistema operativo. Vuelve a planificar e incluye esto como un criterio de aceptación explícito (AC-4), con su propio test.
```

Lee el plan mejorado. Después, apruébalo.

## Paso 4: construye hasta estar en verde. Tu compañero revisa. Abre la PR

Aprueba el plan e incluye la definición de terminado:

```
Aprobado. Al terminar: ejecuta ./mvnw test y npm test, e informa de los dos recuentos. Los nuevos ids de elementos deben registrarse en src/test/javascript/setup/loadApp.js. Después, reinicia la app para que pueda probarla.
```

Aprueba a mano la primera edición de un archivo y lee el diff. Después, sube el dial de confianza (**Shift+Tab** hasta accept edits; **en Claude Desktop, elige Accept edits en el selector de modo**) para que no te pregunte por cada archivo.

Es normal que falle un test de Jest: el nuevo id `theme-toggle` no está en el harness. Observa cómo Claude lee el fallo, registra el id y vuelve a ejecutar los tests. Las dos suites en verde: Jest 48, Java 25.

Después:

```
/code-review
```

Corrige un hallazgo y crea un ticket para el otro, explicando el motivo. Vuelve a ejecutar las suites. Pide a la persona que tienes al lado que lea el diff. Después:

```
Abre la PR con un resumen que pueda entender alguien que no sea ingeniero: qué ha cambiado, cómo comprobarlo y qué se ha dejado fuera a propósito.
```

Opción C (Claude Code en la web): omite "reinicia la app para que pueda probarla" y pide el resultado de `git diff --stat`.

## Has terminado cuando

- [ ] Has explicado el código en dos frases a la persona que tienes al lado
- [ ] `CLAUDE.md` tiene unas diez líneas e incluye la regla de pom.xml
- [ ] Has rechazado el primer plan y has conseguido uno mejor con AC-4
- [ ] Las dos suites están en verde: Jest 48, Java 25
- [ ] Has ejecutado `/code-review` y has resuelto un hallazgo
- [ ] Hay una PR abierta (o una rama subida) con un resumen claro

**Insignia: Shipper.** Enseña a un mentor la PR abierta, el plan que rechazaste y las dos suites en verde.

## Si te atascas

- ¿Claude edita archivos antes de que apruebes el plan? No estás en modo plan. Pulsa Shift+Tab y comprueba la línea de estado. En Claude Desktop, comprueba el selector de modo.
- ¿Demasiadas solicitudes de permiso? Después de leer el primer diff, sube el dial a accept edits.
- ¿El fallo de Jest no menciona el harness? Lee el mensaje: indica en qué archivo hay que registrar el id.
- ¿No tienes `gh` o permisos para hacer push? Una rama local y un resumen escrito de la PR también valen para la insignia.
- ¿Llevas cinco minutos atascado? Levanta la mano.
