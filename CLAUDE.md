# CLAUDE.md

Dashboard de operaciones de Marlowe & Finch: API REST de solo lectura (Spring Boot 3.2, Java 17, Spring JDBC, Flyway) más una página de JavaScript plano en `src/main/resources/static/` (sin build; gráficos SVG inline).

- Tests: `./mvnw test` (Java, H2) y `npm test` (Jest + jsdom). Arrancar: `docker compose up -d db && ./mvnw spring-boot:run`, o `SPRING_PROFILES_ACTIVE=demo ./mvnw spring-boot:run` sin Docker. Con la app en marcha, tras tocar `static/` ejecuta `./mvnw process-resources`.
- Backend: un controller por área sobre `DashboardRepository` / `VendorRepository` (SQL plano); endpoints `GET /api/...`. "Hoy" está fijado a 2026-09-21: usa el bean `Clock`, nunca `LocalDate.now()`.
- Frontend: todo `app.js` va dentro de `initApp(document, fetchImpl)`. Al añadir un `id` en `index.html`, regístralo en `REGISTERED_IDS` de `src/test/javascript/setup/loadApp.js`.
- Colores solo como variables CSS en los bloques de tema de `style.css` (`data-theme` en `<html>`); `theme.test.js` lo comprueba.
- La falta de validación de fechas en `DateRange` es intencionada (TODO-232): no la arregles sin ticket.
- pom.xml dependencies are frozen. Any change needs a CHG ticket.
