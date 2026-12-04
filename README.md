<<<<<<< HEAD
# Campus Events (`workshop-api` + `workshop-ui`)

Campus event management and seat booking application built with Spring Boot 4 (Java 21) and React 19 + Vite.

## Tech Stack
- **Backend:** Java 21, Spring Boot 4.2.0, Spring Web MVC, Spring Data JPA, Jakarta Bean Validation, H2 Database
- **Frontend:** React 19, Vite 8, plain CSS (`workshop-ui/`)

## Requirements
- Java 21
- Node.js 20+ (for `workshop-ui`)

## Environment Setup
Copy `.env.example` to `.env` (or export variables) when overriding defaults:
- `SERVER_PORT` (default `8080`)
- `SPRING_DATASOURCE_URL` (default `jdbc:h2:mem:eventsdb`)
- `SPRING_H2_CONSOLE_ENABLED` (default `true` in local `application.properties`, set `false` in production)
- `SPRING_JPA_SHOW_SQL` (default `true` in local `application.properties`, set `false` in production)
- `APP_CORS_ALLOWED_ORIGINS` (default `http://localhost:5173`)

## Running Locally
1. **Backend:**
   ```powershell
   .\mvnw.cmd spring-boot:run
   ```
   API runs at `http://localhost:8080/api/events`.
2. **Frontend:**
   ```powershell
   npm --prefix workshop-ui install
   npm --prefix workshop-ui run dev
   ```
   UI runs at `http://localhost:5173`.

## Testing
```powershell
.\mvnw.cmd test
```

## API & Architecture Documentation
Persistent project documentation and context live in [`docs/`](docs/CONTEXT.md):
- [Context](docs/CONTEXT.md)
- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API Contract](docs/API_CONTRACT.md)
- [Database](docs/DATABASE.md)
- [Decisions](docs/DECISIONS.md)
- [Business Rules](docs/BUSINESS_RULES.md)
- [Security](docs/SECURITY.md)
- [Error Handling](docs/ERROR_HANDLING.md)
- [Validation](docs/VALIDATION.md)
- [Testing](docs/TESTING.md)
- [Deployment](docs/DEPLOYMENT.md)

## Project Structure
- `src/main/java/com/workshop/workshop_api/` — Spring Boot backend (`config`, `controller`, `service`, `repository`, `model`, `exception`)
- `src/main/resources/` — `application.properties` and `data.sql` seed data
- `src/test/java/com/workshop/workshop_api/` — Integration, validation, concurrency, and CORS tests
- `workshop-ui/` — React + Vite frontend
- `docs/` — Project architecture, API contract, rules, and context docs
=======
<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/c64cdec5-30a4-4cb3-95c8-e72f95d5edaf

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
>>>>>>> 8696842 (feat: initialize Grantha library management system application and design files)
