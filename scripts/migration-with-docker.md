Start required services (Postgres + Temporal) and let Postgres become healthy:
docker compose up -d postgresql temporal
Run the one-shot migration service (it will deploy migrations and generate Prisma clients):
docker compose up migrate
The service runs, prints output, then exits. Check logs if anything fails.
After success, start the rest of the stack:
docker compose up -d app worker temporal-ui temporal-admin-tools
