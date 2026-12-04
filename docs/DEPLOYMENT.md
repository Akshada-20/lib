# Deployment & Environment

## Environment Variables

See `.env.example` for all supported variables.

| Variable | Default (Dev) | Production Recommendation |
| --- | --- | --- |
| `SERVER_PORT` | `8080` | `8080` (or platform-assigned port) |
| `SPRING_DATASOURCE_URL` | `jdbc:h2:mem:eventsdb` | Persistent SQL JDBC URL (e.g., PostgreSQL) |
| `SPRING_H2_CONSOLE_ENABLED` | `true` | `false` |
| `SPRING_JPA_SHOW_SQL` | `true` | `false` |
| `APP_CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Deployed frontend origin URL |

## Build & Run Commands

- **Run locally (dev):** `.\mvnw.cmd spring-boot:run`
- **Run tests:** `.\mvnw.cmd test`
- **Build production JAR:** `.\mvnw.cmd clean package`
- **Run production JAR:** `java -jar target/demo-0.0.1-SNAPSHOT.jar`

## Health & Logging

- Application logs via Spring Boot default SLF4J/Logback to stdout (no sensitive data logged).
- Never commit `.env` or production database credentials.
