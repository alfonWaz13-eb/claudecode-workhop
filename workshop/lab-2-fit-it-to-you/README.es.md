# Lab 2: Adáptalo a ti

[English version](README.md)

**Parte 4, Adapta el bucle. 25 minutos. Insignia: Toolmaker.**

El coste, la revisión de seguridad, el sistema en vivo y tu conocimiento guardado como una skill. Sigue en la sesión del Lab 1.

## Paso 1: /usage. Apunta cuánto ha costado TODO-231

```
/usage
```

Apunta en tu tarjeta de insignias el tiempo real y el coste de TODO-231. Es la cifra que puedes llevar a la reunión. ¿Te sobra tiempo? Prueba los diales con algo pequeño:

```
/model sonnet
/effort medium
Añade un enlace al favicon en index.html.
```

Para el trabajo rutinario, usa la configuración más barata que funcione de forma fiable.

## Paso 2: ejecuta /security-review en tu cambio. Resuelve un hallazgo

```
/security-review
```

Revisa tu propio cambio en busca de problemas de seguridad antes de la PR. Es probable que encuentre que el valor del tema guardado en localStorage se lee sin validar. Resuelve un hallazgo: corrígelo o crea un ticket explicando el motivo.

Después, prueba la regla que siempre se aplica. Copia `docs/examples/settings.hooks.json` en `.claude/settings.json` y `docs/examples/hooks/pom-guard.sh` en `.claude/hooks/pom-guard.sh`. Haz ejecutable el script, inicia una sesión nueva y pide:

```
Añade lodash a pom.xml.
```

El hook bloquea la edición con el mensaje "pom.xml dependencies are frozen. A change needs a CHG ticket." CLAUDE.md es una recomendación. Un hook es un muro.

## Paso 3: /mcp. Pregunta a la base de datos qué transportista te ha fallado

```
/mcp
```

Comprueba que `postgres` está conectado (es el servidor de `.mcp.json`, que lee la base de datos de Docker Compose; si no lo está, ejecuta `docker compose up -d db`). Después:

```
¿Qué transportista entregó tarde más veces la semana pasada y cuántas entregas fueron? Usa la base de datos.
```

Observa cómo consulta el esquema, escribe la consulta y responde con una cifra. Haz otra pregunta: "¿y en los últimos 30 días, por transportista?"

**¿No tienes MCP?** Las mismas entregas están en el repositorio, en `docs/data/deliveries-last-30-days.csv` (pedido, transportista, fecha prometida, fecha de entrega y días de retraso). Haz la misma pregunta e indica esa ruta. Compara el resultado con alguien que haya usado la base de datos: las mismas cifras, distinto alcance.

## Paso 4: guarda tu definición de terminado como una skill. Llámala por su nombre

Convierte la definición de terminado del Lab 1 en una skill. Hay una plantilla en `docs/examples/release-check.SKILL.md`.

```
Crea .claude/skills/release-check/SKILL.md a partir de docs/examples/release-check.SKILL.md. Baseline: Java 25, Jest 48 (el recuento después de TODO-231). Un recuento por debajo de la baseline es un FAIL, aunque todos los tests pasen.
```

Después, ejecútala por su nombre:

```
/release-check
```

Debe ejecutar las dos suites, informar de los dos recuentos e indicar que se mantiene la baseline. Ahora borra un test de Jest y vuelve a ejecutar `/release-check`. Debe fallar, aunque pasen todos los tests que quedan. Restaura el test.

## Has terminado cuando

- [ ] Has apuntado en tu tarjeta el coste y el tiempo real de TODO-231
- [ ] Has ejecutado `/security-review` y has corregido un hallazgo o has creado un ticket para resolverlo
- [ ] El hook de pom.xml ha bloqueado una edición en tu pantalla (o has leído por qué lo haría)
- [ ] Has respondido a la pregunta sobre los retrasos de los transportistas, con la base de datos o con el CSV
- [ ] `/release-check` se ejecuta por su nombre y falla cuando se elimina un test

**Insignia: Toolmaker.** Enseña a un mentor cómo `/release-check` se ejecuta por su nombre y comprueba la baseline. También vale un hook que haya bloqueado una edición en tu pantalla.

## Si te atascas

- ¿`/mcp` indica que `postgres` ha fallado? ¿La base de datos está en marcha (`docker compose ps`)? Si no puedes usar Docker, usa el CSV de `docs/data/`. Lo importante del lab es la pregunta, no cómo se accede a los datos.
- ¿La skill no se ejecuta por su nombre? Comprueba que el nombre de la carpeta coincide con `name:` en el frontmatter e inicia una sesión nueva para que se cargue.
- ¿La skill da el visto bueno aunque falte un test? No está comprobando la baseline. Corrige la skill, no el resultado.
