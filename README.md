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

# Grantha Library Management System

A production-ready, multi-tenant library management system built with React, TypeScript, Express, and Vite.

View app in AI Studio: https://ai.studio/apps/c64cdec5-30a4-4cb3-95c8-e72f95d5edaf

## Features

- **Multi-tenant architecture**: Support for multiple independent libraries
- **Role-based access control**: Member, Librarian, and Admin roles
- **Catalogue management**: Book titles, copies, and availability tracking
- **Circulation desk**: Issue, return, and renew books with business rule enforcement
- **Automated fine calculation**: Configurable policies with grace periods and caps
- **Member management**: Registration, status tracking, and loan history
- **Reports & analytics**: Dashboard summaries, overdue reports, transaction ledgers
- **Audit logging**: Complete activity tracking for compliance
- **CSV export**: Overdue loans and circulation ledger reports

## Tech Stack

**Frontend:**
- React 19 + TypeScript
- Vite 8
- Tailwind CSS 4
- Motion (animations)
- Lucide React (icons)

**Backend:**
- Node.js + Express 4
- TypeScript
- Layered architecture (Routes → Controllers → Services → Repositories → Store)
- JSON file storage (data/grantha-db.json)
- HMAC-signed Bearer tokens
- scrypt password hashing

## Architecture

```
backend/src/
├── server.ts              # Entry point (Vite integration)
├── app.ts                 # Express app (28 API endpoints)
├── config/                # Environment configuration
├── constants/             # Enum constants
├── utils/                 # Crypto, date, CSV utilities
├── middlewares/           # Auth, security, error handling
├── controllers/           # Request handlers
├── services/              # Business logic (35 business rules)
└── repositories/          # Data access layer
    ├── Store.ts           # JSON file storage wrapper
    └── index.ts           # All repositories
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed architecture diagrams and data flows.

## Run Locally

**Prerequisites:**  Node.js 18+

1. **Install dependencies:**
   ```bash
   npm install
   ```

<<<<<<< HEAD
1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
>>>>>>> 8696842 (feat: initialize Grantha library management system application and design files)
=======
2. **Configure environment (optional):**
   ```bash
   cp .env.example .env
   ```
   - `PORT`: Server port (default: 3000)
   - `SESSION_SECRET`: Token signing secret (auto-generated if not set)
   - `GRANTHA_ADMIN_PASSCODE`: Admin passphrase (optional, for first-run setup)

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   ```
   http://localhost:3000
   ```

5. **First-run setup:**
   - Navigate to login page
   - Complete the passphrase bootstrap (minimum 6 characters)
   - Log in with seed data credentials:
     - **Librarian:** `meera.iyer@library.edu.in` / `Grantha@123` / role: `librarian`
     - **Member:** `MEM-2026-0418` / `Grantha@123` / role: `member`
     - **Admin:** `admin.office@library.edu.in` / `Grantha@123` / role: `admin`

## Documentation

- [CONTEXT.md](docs/CONTEXT.md) - Project overview and constraints
- [REQUIREMENTS.md](docs/REQUIREMENTS.md) - 35 backend requirements
- [API_CONTRACT.md](docs/API_CONTRACT.md) - All 28 API endpoints
- [DATABASE.md](docs/DATABASE.md) - JSON schema specification
- [BUSINESS_RULES.md](docs/BUSINESS_RULES.md) - 35 business rules
- [SECURITY.md](docs/SECURITY.md) - Authentication and authorization
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) - System architecture
- [DECISIONS.md](docs/DECISIONS.md) - Architecture decision records
- [CHANGELOG.md](docs/CHANGELOG.md) - Implementation history

## API Endpoints

**Auth:**
- `GET /api/auth/status` - Check initialization state
- `POST /api/auth/bootstrap` - First-run passphrase setup
- `POST /api/auth/login` - Bearer token login
- `POST /api/auth/logout` - Session invalidation
- `GET /api/auth/me` - Current user info

**Catalogue:**
- `GET /api/catalogue` - Public catalogue (with optional auth)
- `GET /api/catalogue/:id` - Book detail
- `POST /api/catalogue` - Create title (staff)
- `PATCH /api/catalogue/:id` - Update title (staff)
- `POST /api/catalogue/:id/copies` - Add copy (staff)
- `PATCH /api/copies/:copyId` - Update copy status (staff)
- `GET /api/copies` - Search copies (staff)

**Members:**
- `GET /api/my-loans` - Self-service loans (members)
- `GET /api/members` - List members (staff)
- `GET /api/members/:memberId/loans` - Member loan history (staff)
- `POST /api/members` - Create member (staff)
- `PATCH /api/members/:memberId` - Update member (staff)

**Circulation:**
- `GET /api/dashboard` - Staff dashboard
- `GET /api/loans` - Query loans (staff)
- `POST /api/circulation/issue` - Issue book (staff)
- `POST /api/circulation/return` - Return book (staff)
- `POST /api/circulation/renew` - Renew loan (staff)
- `POST /api/loans/:loanId/adjust-fine` - Adjust fine (staff)

**Reports:**
- `GET /api/reports` - Transaction and overdue reports
- `GET /api/reports/export` - CSV export

**Admin:**
- `GET /api/policy` - View policy
- `PUT /api/policy` - Update policy (admin)
- `GET /api/admin/users` - List users (admin)
- `PATCH /api/admin/users/:userId/role` - Change role (admin)
- `GET /api/audit` - Audit events (admin)

## Business Rules

The system enforces 35 business rules covering:
- Authentication & authorization (5 rules)
- Catalogue management (4 rules)
- Member management (3 rules)
- Circulation operations (11 rules)
- Fine calculation (6 rules)
- Reporting & audit (3 rules)
- Multi-tenancy (3 rules)

See [BUSINESS_RULES.md](docs/BUSINESS_RULES.md) for complete details.

## Development

**Build for production:**
```bash
npm run build
```

**Run production build:**
```bash
npm start
```

**Type checking:**
```bash
npm run lint
```

**Fallback to old backend:**
```bash
npm run dev:old
```

## License

Built with [Google AI Studio](https://ai.studio)
>>>>>>> f8b6179 (Initial commit)
