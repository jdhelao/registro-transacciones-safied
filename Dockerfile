# Imagen oficial y gratuita en Docker Hub: Node.js 22 sobre Alpine Linux
FROM node:22-alpine

WORKDIR /app

# 1. Instalar dependencias exactas definidas en el lockfile
COPY package.json package-lock.json ./
RUN npm ci

# 2. Copiar configuracion, contrato inteligente, pruebas y scripts
COPY hardhat.config.ts tsconfig.json ./
COPY contracts/ contracts/
COPY test/ test/
COPY scripts/ scripts/

# 3. Compilar el contrato Solidity al construir la imagen
RUN npx hardhat compile

# 4. Por defecto, el contenedor ejecuta las pruebas automatizadas del contrato
CMD ["npx", "hardhat", "test"]
