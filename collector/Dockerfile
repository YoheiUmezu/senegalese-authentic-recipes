# One-off, isolated collector image. Playwright version pinned to match package.json.
# Image name: senegalese-recipes-collector:local (see docker-compose.yml). Removed by scripts/cleanup-docker.sh.
FROM mcr.microsoft.com/playwright:v1.66.1-noble

LABEL project="senegalese-recipes"
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY src ./src
COPY seeds.txt ./seeds.txt
COPY fixtures ./fixtures

# raw/ is bind-mounted at /data/raw by docker-compose; nothing secret is baked into the image (HOST_PUBLIC_IP is a run-time env var only).
ENV NODE_ENV=production
USER pwuser
# collect.mjs runs the VPN gate (exit in the expected country, SN by default, + via the tunnel; see vpn-check) itself and aborts (non-zero) before any request if it fails.
ENTRYPOINT ["node", "src/collect.mjs", "--seeds", "/app/seeds.txt", "--out", "/data/raw"]
