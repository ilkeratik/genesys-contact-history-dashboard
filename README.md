# Genesys Contact History & Agent Workspace

A **customizable 5-widget React 19 + TypeScript agent desktop** powered by the companion DDD / Hexagonal Spring Boot 3.5 backend ([ilkeratik/genesys-cloud-spring-boot-starter](https://github.com/ilkeratik/genesys-cloud-spring-boot-starter)).

Customer profiles and notes come from your **External CRM** via `ExternalCrmPort` (keeping PII inside EU CRM systems), while **Genesys Cloud** correlates multi-channel interaction history by opaque External CRM ID (`conversationFilters.externalTag`), enriched via app-layer Caffeine caches.

![Agent Workspace — Agent Focus](docs/screenshots/dashboard-workspace.png)

## Agent Workspace Widgets

| Widget | Capabilities |
| --- | --- |
| **Customer 360°** | Search by name, CRM ID, or account code (`/`), verification badge (`Verified` / `Partial` / `Unverified`), masked email/phone/account with **Show / Hide Details**, repeat-contact alert, KPIs (Interactions, Avg Handle, FCR %), Channel Mix bar, and inline **Add Note** composer backed by `POST /api/v1/customers/{crmId}/notes`. |
| **Contact History** | Filterable 31-day table (Voice, Chat, Email, Message), queue & window selectors, filtered interaction counter with **Clear filters**, escalation badges, keyboard row navigation, and **Export CSV** with confirmation. |
| **Interaction Details** | Proportional IVR → Wait → Talk → Hold → Wrap-up timeline, participants, interactive **Call Recording waveform preview** (play/pause + progress scrubber), and **Case Details** editor with unsaved-changes badge, removable custom fields, and save confirmation. |
| **My Status & Skills** | Live agent presence, interactive presence quick-switcher (`Available`, `On Queue`, `Busy`, `Break`), ACD status, assigned queues, and routing skills. |
| **Queue Overview** | Waiting count, active/on-queue ratio with **capacity load bars**, EWT, `SLA Risk` indicators, and click-to-filter integration with Contact History. |

## Architecture & Reusability

```text
src/
├── api.ts                        # Typed API client (ApiError + AbortSignal + POST notes)
├── layouts.ts                    # Personas, widget catalog & 3 grid presets
├── types.ts                      # Domain & API response interfaces
├── utils/format.ts               # Duration, date, masking & CSV export helpers
├── hooks/
│   ├── useTheme.ts               # Light/dark theme state + localStorage
│   ├── useDashboardLayout.ts     # Drag/resize grid, presets & widget visibility
│   ├── useCallSimulation.ts      # Active call screen-pop & PCI pause timer
│   ├── useWorkspaceData.ts       # AbortController-managed fetches & note creation
│   └── useKeyboardShortcuts.ts   # /, ↑/↓, E, ?, Esc bindings
├── components/
│   ├── layout/                   # Topbar, ScreenPopBar, LayoutToolbar
│   ├── ui/                       # Badge, WidgetCard, WidgetErrorBoundary, Skeleton, ShortcutsModal
│   └── *Widget.tsx               # 5 focused workspace widgets + LoginView
└── __tests__/                    # Vitest suites (format, layouts, api)
```

Each widget renders inside `WidgetCard` wrapped by a dedicated `WidgetErrorBoundary` so a rendering fault stays isolated to a single card without disrupting the rest of the desktop.

## Visual Gallery

### Sign In & Role Presets
![Role Selection Login Screen](docs/screenshots/dashboard-login.png)

### Customer 360° & Live CRM Notes (Filtered History)
![Customer 360 Unmasked Details and Live CRM Note](docs/screenshots/dashboard-customer-notes.png)

### Supervisor Layout & Queue Load Bars
![Supervisor Preset with Queue Overview at Top](docs/screenshots/dashboard-supervisor.png)

### Customize Layout & Widget Picker
![Customize Layout Mode with Presets and Widget Picker](docs/screenshots/dashboard-customize.png)

### Interaction Details, Recording Waveform & Queues
![Recording Playback Waveform, Saved Case Details, Agent Status, and Queues](docs/screenshots/dashboard-details-queues.png)

### Keyboard Shortcuts
![Keyboard Shortcuts Dialog](docs/screenshots/dashboard-shortcuts.png)

### Dark Mode & PCI Recording Pause
![Dark Mode Workspace with Recording Paused](docs/screenshots/dashboard-dark-mode.png)

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `/` | Focus customer search |
| `↑` / `↓` | Select previous / next interaction |
| `E` | Toggle Customize Layout mode |
| `?` | Open Keyboard Shortcuts dialog |
| `Esc` | Close open panel or dialog |

## Run Locally

1. Start the companion backend & WireMock sandbox (exposes `:8080`):

```bash
git clone https://github.com/ilkeratik/genesys-cloud-spring-boot-starter.git
cd genesys-cloud-spring-boot-starter
cp .env.example .env
docker compose up --build
```

2. Start this React 19 dashboard (`:5173` proxies `/api` to `:8080`):

```bash
cp .env.example .env
npm install
npm run dev
```

3. Open `http://localhost:5173` and select **Sofia Martins** (`Agent Focus`) or **Ilker Atik** (`Supervisor`).

## Test, Typecheck & Build

```bash
npm test
npm run typecheck
npm run build
```

Docker production image (`nginx` serving static assets and proxying `/api` via `BACKEND_URL`):

```bash
docker build -t genesys-agent-workspace .
docker run -p 3000:80 -e BACKEND_URL=http://host.docker.internal:8080 genesys-agent-workspace
```

## License

MIT — see [LICENSE](LICENSE).
