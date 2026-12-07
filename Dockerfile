FROM node:24-alpine

WORKDIR /app

# Dependencies are installed into a named volume by the compose stack so
# container restarts reuse the exact same dependency tree.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

EXPOSE 3000

CMD ["npm", "run", "dev", "--", "-H", "0.0.0.0"]
