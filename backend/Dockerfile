FROM node:24-alpine

WORKDIR /app

# Instala as dependências primeiro para aproveitar o cache do Docker.
# As devDependencies ficam na imagem para os testes também rodarem nela.
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json vitest.config.mts ./
COPY src ./src
COPY tests ./tests
RUN npm run build

EXPOSE 3001

# Prepara o banco (migrações + seed) e só então sobe a API.
CMD ["sh", "-c", "node dist/database/migrate.js && exec node dist/server.js"]
