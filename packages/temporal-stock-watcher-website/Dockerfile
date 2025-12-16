FROM node:22-slim AS base

FROM base AS deps
WORKDIR /app
COPY package.json yarn.lock .yarnrc.yml .yarn ./
RUN corepack enable && yarn install

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
# Copy the repository into the image; build the website workspace
COPY . .
RUN corepack enable && yarn workspace temporal-stock-watcher-website build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
# Copy the built website files from the builder image (builder workdir is /app)
COPY --from=builder /app ./
RUN corepack enable

EXPOSE 3000
CMD ["yarn", "workspace", "temporal-stock-watcher-website", "start"]
