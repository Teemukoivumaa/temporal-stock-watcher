# Temporal Stock Watcher

A real-time stock monitoring application built with **Next.js**, **Temporal**, and **Yahoo Finance**. This monorepo contains a Next.js frontend (`temporal-stock-watcher-website`) and a Temporal worker (`temporal-worker`) that runs workflows and activities.

## ✅ Features

- **Real-time Stock Monitoring**: Watch stocks for target prices using Temporal workflows.
- **Price History Visualization**: Interactive charts for watches (powered by Recharts).
- **Scheduled Checks**: Create recurring schedules to check prices automatically.
- **Run-Once Schedule Logic**: Scheduled workflows perform a single check and exit (no infinite loops).
- **Telegram Notifications**: Optional alerts when targets are reached.
- **Modern Frontend**: Built with Next.js and SWR for client-side data fetching and caching.

---

## 🔧 Prerequisites

- Node.js (recommended 18+)
- Yarn v4 (project uses Yarn workspaces)
- Docker & Docker Compose (optional, for running Temporal via containers)

---

## 🚀 Quickstart (development)

There are two options: run services locally via the Temporal CLI or run everything with Docker Compose.

### Local (Yarn)

1. Install dependencies:

```bash
yarn install
```

2. Start the Temporal dev server (local binary):

```bash
yarn start:server
```

3. Start the Temporal worker (in a separate terminal):

```bash
yarn workspace temporal-worker start.watch
# or for a single run
yarn workspace temporal-worker start
```

4. Start the Next.js frontend (another terminal):

```bash
yarn start:website
# or
yarn workspace temporal-stock-watcher-website dev
```

Visit http://localhost:3000 for the web UI and http://localhost:8080 for the Temporal Web UI.

### Docker Compose

You can run the full stack with Docker:

```bash
docker compose up --build
```

This brings up the Temporal server, UI, PostgreSQL, the Next.js app and the worker. The Temporal UI will be at http://localhost:8080 and the website at http://localhost:3000.

---

## ⚙️ Environment variables

Create a `.env` file in the project root (or set them in your environment). Common variables:

- `TELEGRAM_BOT_TOKEN` — Telegram bot token for notifications (optional)
- `TELEGRAM_CHAT_ID` — Chat ID to send notifications to (optional)
- `TEMPORAL_ADDRESS` — Host:port for Temporal server (defaults to `localhost:7233` when running locally)

Note: The worker and frontend will read `TEMPORAL_ADDRESS` to connect to Temporal when running in containers or non-standard environments.

---

## 📁 Project structure

- `packages/temporal-stock-watcher-website` — Next.js frontend and API routes
- `packages/temporal-worker` — Temporal workflows, activities, and worker
- `docker-compose.yml` — Optional compose setup to run Temporal and services in containers

---

## 🧪 Testing & Building

- Run worker tests:

```bash
yarn workspace temporal-worker test
```

- Build everything:

```bash
yarn build
```

- Build specific package:

```bash
yarn workspace temporal-worker build
yarn workspace temporal-stock-watcher-website build
```

---

## 📦 Deployment / Docker

- The repo includes Dockerfiles for the worker (`packages/temporal-worker/Dockerfile.worker`) and the website (`packages/temporal-stock-watcher-website/Dockerfile`). You can build them with Docker or use `docker compose` as shown above.

---

## License

MIT
