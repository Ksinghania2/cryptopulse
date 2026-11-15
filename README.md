# CryptoPulse

Full-stack crypto dashboard: Angular 17 frontend + Spring Boot 3.5 backend, backed by PostgreSQL and Redis.

## Architecture

- `src/` — Angular 17 standalone app (TypeScript, SCSS, Tailwind).
- `backend/` — Spring Boot 3.5 (Java 25) REST API.
- `backend/docker-compose.yml` — PostgreSQL (pgvector), Redis, pgAdmin.
- The frontend's **Long-term** page (`/investments`) introduces precious metals, real estate and REITs, commodities, private markets, and tangible collectibles.

## Prerequisites

- Node.js 18 or 20 LTS (Angular 17 does not support Node 24).
- Java 25 (LTS).
- Maven 3.9+ (or use `backend/mvnw`).
- Docker (for Postgres/Redis).

## Run the backend

```bash
cd backend
$env:DB_PASSWORD = "<your-local-database-password>"
docker compose up -d          # starts Postgres (5433), Redis (6379), pgAdmin (5050)
.\mvnw.cmd spring-boot:run    # API on http://localhost:8081
```

`DB_PASSWORD` is required and is read from the environment by both Docker Compose
and Spring Boot. Do not commit the password or a local `.env` file.

## Run the frontend

```bash
npm install
npm start                     # dev server on http://localhost:4200
# If port 4200 is already occupied:
npm start -- --port 4202
```

## Build

```bash
npm run build                 # Angular production build -> dist/crypto-pulse
cd backend && mvn package     # Spring Boot jar
```

## Tests

```bash
npm test                      # Karma/Jasmine (frontend)
cd backend && mvn test        # JUnit (backend)
```

## Configuration

- Frontend API base URL: `src/environments/environment.ts` (`javaUrl`).
- Backend DB/Redis/CORS: `backend/src/main/resources/application.properties`
  (`app.cors.allowed-origin`, `spring.datasource.*`).

## Notes

- Whale transactions are synthetically generated for demo purposes.
- MetaMask is required for wallet features.
