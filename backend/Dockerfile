FROM node:22-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-venv \
    python3-pip \
    ghostscript \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY requirements.txt ./
COPY scripts/ ./scripts/
COPY tsconfig.json ./
COPY src/ ./src/
RUN mkdir -p uploads

RUN npm run build

EXPOSE 4000
CMD ["npm", "start"]
