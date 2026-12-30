FROM node:22-bookworm-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 CI=true
RUN npm install -g pnpm@12.11.2
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
EXPOSE 3000
# A build pré-renderiza o catálogo, então só roda com a API no ar.
CMD ["sh", "-c", "set -a; [ -z \"$SEBO_API_ENV_FILE\" ] || . \"$SEBO_API_ENV_FILE\"; set +a; pnpm build && exec pnpm start"]
