# Genesys Cloud Contact History & Agent Dashboard

Customizable, drag-and-resize React 19 + TypeScript **agent desktop** backed by **External CRM ID** lookups (`externalTag` correlation — zero customer PII stored in Genesys Cloud) and a clean, non-technical workspace for support agents.

- **Backend API & Starter:** [ilkeratik/genesys-cloud-spring-boot-starter](https://github.com/ilkeratik/genesys-cloud-spring-boot-starter) (DDD/Hexagonal Spring Boot 3.5 sample app with `ExternalCrmPort`, `InteractionHistoryPort`, `RoutingDirectoryPort`, and app-layer Caffeine caching over a lean non-web starter ACL).

![Agent Workspace & Contact History Dashboard](docs/screenshots/dashboard-workspace.png)

## Why No Technical Info in the Agent UI?

- Agents need customer context, verification status, contact history, case details, and queue status — **not** `X-Correlation-Id`, `PATCH` verbs, Swagger links, hostnames, API trace consoles, or Caffeine cache eviction buttons.
- Technical observability, cache telemetry (`/api/v1/genesys/cache/stats`), OpenAPI docs (`/swagger-ui.html`), and Actuator probes stay exclusively in the backend/ops tooling.

## EU / GDPR Zero-PII-in-Genesys Lookup

- Customer profiles and CRM notes are fetched from the backend's External CRM (`GET /api/v1/customers`, `GET /api/v1/customers/{crmId}`) keyed by an opaque External CRM ID (e.g. `CRM-10482`).
- Interaction history is fetched from Genesys Cloud Analytics via `conversationFilters.externalTag = crmId` (`GET /api/v1/customers/{crmId}/history`), never via Genesys External Contacts.

## Features (5 Agent Widgets)

- **Customer 360°:** Search by name, CRM ID, organization, or account code (`/` shortcut), see verification badge (`Verified` / `Partial` / `Unverified`), masked contact details with **Show / Hide Details**, repeat-contact & escalation alert, Channel Mix bar, FCR %, and CRM notes.
- **Contact History:** Filterable 31-day multi-channel timeline (Voice, Chat, Email, Message) across queues with escalation badges and CSV export.
- **Interaction Details:** Proportional `IVR → Wait → Talk → Hold → Wrap-up` segment timeline, participants (customer name resolved from CRM), call recordings, and editable **Case Details**.
- **My Status & Skills:** Live presence, routing status, assigned queues, and routing skills.
- **Queue Overview:** Waiting customers, active/on-queue agents, estimated wait time (EWT), and `SLA Risk` indicators.
- **Customizable Layout (`react-grid-layout` v3):** Drag, resize, show/hide any widget, switch presets (*Agent Focus*, *Supervisor*, *Compact*), toggle light/dark mode — persisted automatically in `localStorage`. Keyboard shortcuts: `/` search, `↑`/`↓` row nav, `E` customize layout.
- **Active Call Screen-Pop Simulation:** Live timer bar with CRM ID badge, topic, MFA status, and **Pause Recording (PCI)** toggle.

## Screenshots

### Agent Role Selection (Demo Sign-In)
![Agent Login View](docs/screenshots/dashboard-login.png)

### Interaction Details, My Status & Skills, and Queue Overview
![Interaction Details and Queue Overview](docs/screenshots/dashboard-details-queues.png)

### Dark Mode, PCI Pause & Revealed Customer Details
![Dark Mode & PCI Pause](docs/screenshots/dashboard-dark-mode.png)

### Customize Layout (Drag, Resize, Presets & Widget Picker)
![Customize Layout Mode](docs/screenshots/dashboard-customize.png)

## Running Locally

1. Start the backend + WireMock sandbox from [genesys-cloud-spring-boot-starter](https://github.com/ilkeratik/genesys-cloud-spring-boot-starter):

```bash
git clone https://github.com/ilkeratik/genesys-cloud-spring-boot-starter.git
cd genesys-cloud-spring-boot-starter
docker compose up --build
```

Backend runs on `http://localhost:8080` (dev/ops Swagger UI at `http://localhost:8080/swagger-ui.html`).

2. Start this React agent dashboard (Vite proxies `/api` to `http://localhost:8080`):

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
