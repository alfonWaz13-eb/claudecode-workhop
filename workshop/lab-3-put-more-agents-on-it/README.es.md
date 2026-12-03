# Lab 3: Pon más agentes a trabajar

[English version](README.md)

**Parte 5, Escálalo. 20 minutos. Insignia: Orchestrator.**

De una persona a toda la organización: subagentes, una rutina programada, una sesión que puedes seguir desde cualquier lugar y un intercambio con otra mesa.

## Paso 1: TODO-232. Pide tres subagentes

El ticket es `docs/tickets/TODO-232.md`: validación en el servidor. Pide tres subagentes por su nombre y comprueba que solo vuelven los resúmenes:

```
Lee docs/tickets/TODO-232.md. Hazlo con tres subagentes, en este orden:
- auditor: encuentra todos los parámetros de las peticiones que llegan a una consulta de la base de datos y enumera lo que no se comprueba ahora. Devuelve una lista, sin código.
- fixer: implementa la validación que pide el ticket, siguiendo la lista del auditor. No toques el frontend.
- verifier: escribe los tests, ejecuta ./mvnw test y npm test, y compara los dos recuentos con la baseline (Java 25, Jest 48).
Dame el resumen de cada agente y después el resultado conjunto. No pegues sus transcripciones completas en esta sesión.
```

Opcional: las definiciones de los tres agentes están en `docs/examples/agents/`. Cópialas en `.claude/agents/` si quieres reutilizarlas.

## Paso 2: programa la comprobación. Cada noche y solo para informar

```
Programa la comprobación release-check para que se ejecute cada noche a las 02:00 y solo informe: ejecuta /release-check en main y publica el resultado como una nota. No hagas nunca push ni merge. Léeme la rutina antes de guardarla.
```

Revisa la rutina que te lea Claude. Solo debe informar, sin hacer push. Después, búscala en tu lista de ejecuciones programadas.

## Paso 3: inicia una sesión remota. Cierra el portátil

Pasa una tarea pequeña a una sesión que se ejecute en otro lugar. El ticket es `docs/tickets/TODO-233.md`: un endpoint de resumen.

```
Inicia una sesión remota en este repositorio para docs/tickets/TODO-233.md: añade GET /api/summary con tests, ejecuta las dos suites y abre una PR. Lo consultaré desde el móvil.
```

Cierra el portátil. Si tienes la app de Claude en el móvil, ábrela y sigue la sesión. Opción C (Claude Code en la web): tu sesión ya es remota; ábrela en el móvil y enséñasela al mentor.

## Paso 4: ¿te sobra tiempo? Intercambia una receta con otra mesa

Haz un intercambio con otra mesa: ejecuta su skill, brief, hook o rutina en tu repositorio, o préstale los tuyos. Las dos mesas ganan la insignia Borrower, que cuenta doble.

## Has terminado cuando

- [ ] Tres subagentes con nombre han hecho TODO-232 y solo han vuelto sus resúmenes
- [ ] Las dos suites están en verde con los nuevos tests de validación (más de 25 de Java, 48 de Jest)
- [ ] Hay una rutina nocturna que solo informa y Claude te la ha leído antes de guardarla
- [ ] Una sesión remota ha ejecutado una tarea sin que estuvieras delante del teclado
- [ ] Extra: has ejecutado la receta de otra mesa

**Insignia: Orchestrator.** Enseña a un mentor los tres subagentes de TODO-232 y los resúmenes que han devuelto.

## Si te atascas

- ¿Los subagentes devuelven la transcripción completa? Escribe: `Solo resúmenes. Menos de diez líneas cada uno.`
- ¿Tu plan o entorno no permite programar tareas? Escribe la rutina como un prompt en `docs/examples/routine.md` y enséñasela al mentor. Pregúntale qué haría falta para activarla.
- ¿No tienes la app del móvil? Un mentor puede enseñarte la suya. Lo importante es que la sesión siga funcionando con el portátil cerrado.
- ¿Has terminado antes? Usa `/permissions` y mira qué ha bloqueado tu organización. Eso son las managed settings.
