# Genesys Cloud Contact History & Agent Dashboard

Customizable, drag-and-resize React 19 + TypeScript workspace for viewing customer 360° profiles, multi-channel 31-day contact history, recordings, live participant attributes, agent status, queue health, and Caffeine cache telemetry.

- **Backend API & Starter:** [ilkeratik/genesys-cloud-spring-boot-starter](https://github.com/ilkeratik/genesys-cloud-spring-boot-starter) (Spring Boot 3.5, OpenFeign, Resilience4j, OpenAPI 3 / Swagger UI, WireMock sandbox).

![Agent Workspace & Contact History Dashboard](docs/screenshots/dashboard-workspace.png)

## Features

- **Mock Persona Login:** Choose *Agent* or *Supervisor* (`sessionStorage`, no passwords) — loads matching user presence, ACD routing status, queues, and skills from the backend.
- **Drag, Resize & Toggle Widgets (`react-grid-layout` v3):** Rearrange widgets via drag handles, resize from the corner handle, show/hide any widget, switch presets (*Agent Focus*, *Supervisor*, *Compact*), or reset — persisted automatically in `localStorage`.
- **Customer 360° Profile:** Search External Contacts (`GET /api/v1/genesys/contacts?q=`), view tier/org/contact details, KPI summary, and CRM notes.
- **Multi-Channel Contact History:** Filter Voice, Chat, Email, and Messaging across queues and 7d/14d/30d/31d windows (`GET /api/v1/genesys/contacts/{id}/history`). Queue, agent, and wrap-up names are enriched server-side from cached starter lookups.
- **Conversation Inspector & Live `PATCH`:** Inspect participants and recording metadata, edit or add participant attributes, and send live `PATCH` requests with returned `X-Correlation-Id`.
- **Live Queue Health & Cache Telemetry:** View waiting count, active/on-queue agents, and EWT per queue alongside real-time Caffeine hit rates and selective per-region eviction controls.

## Screenshots

### Mock Persona Login
![Mock Login View](docs/screenshots/dashboard-login.png)

### Customize Layout (Drag, Resize, Presets & Widget Picker)
![Customize Layout Mode](docs/screenshots/dashboard-customize.png)

### Conversation Inspector, Live PATCH & Caffeine Cache Telemetry
![Inspector & Cache Telemetry](docs/screenshots/dashboard-inspector-cache.png)

## Running Locally

1. Start the backend + WireMock sandbox from [genesys-cloud-spring-boot-starter](https://github.com/ilkeratik/genesys-cloud-spring-boot-starter):

```bash
git clone https://github.com/ilkeratik/genesys-cloud-spring-boot-starter.git
cd genesys-cloud-spring-boot-starter
docker compose up --build
```

Backend runs on `http://localhost:8080` (Swagger UI at `http://localhost:8080/swagger-ui.html`).

2. Start this React dashboard (Vite proxies `/api`, `/swagger-ui`, and `/v3` to `http://localhost:8080`):

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Docker Build

```bash
docker build -t genesys-contact-history-dashboard .
docker run -p 3000:80 -e BACKEND_URL=http://host.docker.internal:8080 genesys-contact-history-dashboard
```

## License

MIT License — see [LICENSE](LICENSE).
