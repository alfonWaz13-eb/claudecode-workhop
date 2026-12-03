# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es

Dashboard de operaciones de Marlowe & Finch (ops-dashboard): una API REST de solo lectura con Spring Boot 3.2 / Java 17 (Spring JDBC con SQL plano, Flyway, sin JPA) más una página de JavaScript plano en `src/main/resources/static/` (sin build ni framework; los gráficos son SVG inline). El repo es además el material de un taller de Claude Code (`workshop/`, `docs/tickets/`, `docs/examples/`); los tickets TODO-231/232/233 describen el trabajo previsto.

## Comandos

```bash
./mvnw test                                   # tests Java (usan H2 con el perfil demo, sin Docker)
./mvnw test -Dtest=DashboardRepositoryTest    # una clase; añade #metodo para un test concreto
npm test                                      # tests Jest del frontend (jsdom)
npx jest src/test/javascript/render.test.js   # un solo fichero Jest; -t "nombre" filtra por test

docker compose up -d db && ./mvnw spring-boot:run          # app con PostgreSQL 16 (perfil por defecto) en :8080
SPRING_PROFILES_ACTIVE=demo ./mvnw spring-boot:run         # app con H2 en memoria, sin Docker
```

No hay linter configurado. Los datos semilla se regeneran con `python3 tools/make_seed.py` (escribe `V2__seed.sql`, el CSV de `docs/data/` y `docs/data/ANSWER-KEY.md`, este último ignorado por git).

## Arquitectura

- **Backend**: un controller por área (`KpiController`, `DeliveryController`, `TicketController`, `VendorController`, `HealthController`) sobre `DashboardRepository` / `VendorRepository` (SQL con `JdbcTemplate`); las respuestas son `record`s. Todos los endpoints son `GET` bajo `/api` con `from`, `to` (ISO) y `limit` opcionales.
- **"Hoy" está fijado a 2026-09-21** (`ClockConfig`, propiedad `ops.today`): los datos semilla cubren los 90 días anteriores. Todo rango por defecto (`DateRange.resolve`, últimos 30 días) y todo cálculo de "días hasta" debe usar el bean `Clock`, nunca `LocalDate.now()`.
- **Perfiles**: `postgres` (por defecto, `application-postgres.properties`, sobreescribible con `DATABASE_URL/USER/PASSWORD`) y `demo` (H2 en modo PostgreSQL con las mismas migraciones Flyway). Los tests Java usan `@ActiveProfiles("demo")`; las migraciones deben funcionar en ambos motores, y las cifras esperadas en los tests vienen del answer key de `make_seed.py`.
- **Sin validación de entrada a propósito** (`DateRange`): fecha mal formada = 500, `from` > `to` = resultado vacío. Es el ticket TODO-232; no lo "arregles" sin que se pida.
- **Frontend**: todo `app.js` está envuelto en `initApp(document, fetchImpl)` para ejecutarse igual en navegador y en Jest. El arnés `src/test/javascript/setup/loadApp.js` carga `index.html`, simula `fetch` con fixtures de cada endpoint y mantiene `REGISTERED_IDS`: `harness.test.js` falla si `index.html` tiene un `id` que no esté registrado ahí, así que al añadir elementos con id hay que actualizar el arnés (y los tests).

## Restricciones

- `pom.xml` tiene las dependencias congeladas (cambios requieren un ticket CHG; ver `docs/PRE-WORK.md`). No añadas dependencias.
- `.mcp.json` registra un servidor MCP `postgres` de solo lectura contra la base local (`postgresql://ops:ops@localhost:5432/ops`).
- `docs/examples/ci.workflow.yml` es una plantilla de CI; no está activa (no existe `.github/`).
