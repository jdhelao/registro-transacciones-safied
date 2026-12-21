# Registro de transacciones de SAFIED S.A.

Proyecto en Solidity (Hardhat) empaquetado en Docker para registrar y verificar transacciones de inventario de SAFIED S.A. usando un nodo local persistente.

## Sobre el contrato

`contracts/RegistroTransaccionesSafied.sol` lleva un registro inmutable de movimientos operativos sin exponer costos ni datos comerciales en la blockchain:

- Cada movimiento se identifica con una clave compuesta (`empresa:bodega:movimiento:documento`, por ejemplo `3:10:13:8402`).
- Se guardan únicamente datos básicos de trazabilidad (código de empresa, bodega, tipo `I` o `E`, responsable y fecha del bloque) junto con una huella de 64 caracteres.
- Solo la cuenta que despliega el contrato puede registrar o anular movimientos.
- Se evita registrar dos veces una misma clave y las anulaciones conservan el historial.
- Las consultas `verificarIntegridad` y `obtenerTransaccion` permiten revisar cualquier comprobante sin costo de gas.

## Imágenes usadas

- `node:22-alpine`: entorno base para instalar dependencias, compilar con Hardhat y correr las pruebas.
- `ghcr.io/foundry-rs/foundry:stable`: nodo local Anvil con estado persistente en el volumen `cadena_safied`.

## Estructura del proyecto

```text
.
├── contracts/
│   └── RegistroTransaccionesSafied.sol
├── test/
│   └── RegistroTransaccionesSafied.ts
├── scripts/
│   ├── deploy.ts
│   ├── interact.ts
│   └── consultar.ts
├── deployments/
│   └── .gitkeep
├── hardhat.config.ts
├── tsconfig.json
├── package.json
├── package-lock.json
├── Dockerfile
├── .dockerignore
├── compose.yaml
└── README.md
```

## Requisitos

- Docker Desktop o Docker Engine con Docker Compose v2
- Git (solo para clonar el repositorio)

## Ejecutar desde Docker Hub

Para correr las pruebas directamente sin descargar el código fuente:

```bash
docker pull jdhelao/registro-transacciones-safied:1.0
docker run --rm jdhelao/registro-transacciones-safied:1.0
```

La imagen pública está en `https://hub.docker.com/r/jdhelao/registro-transacciones-safied` con las etiquetas `1.0` y `latest`.

## Construir y probar desde el repositorio

```bash
git clone https://github.com/jdhelao/registro-transacciones-safied.git
cd registro-transacciones-safied

docker build -t registro-transacciones-safied:1.0 .
docker run --rm registro-transacciones-safied:1.0
```

## Despliegue e interacción en nodo local

Levanta el nodo Anvil con su volumen persistente y espera a que esté listo (si el puerto `8545` ya está ocupado en tu equipo, revisa con `docker ps` y detén el otro servicio antes de continuar):

```bash
docker compose up -d --wait nodo
```

Despliega el contrato en el nodo (la dirección se guarda en `deployments/31337.json`):

```bash
docker compose run --rm --no-deps contrato npx hardhat run scripts/deploy.ts --network nodo
```

Registra una transacción de prueba (`3:10:13:8402`) y verifica su huella:

```bash
docker compose run --rm --no-deps contrato npx hardhat run scripts/interact.ts --network nodo
```

## Persistencia del estado

Para comprobar que el contrato y los datos siguen disponibles tras recrear el contenedor, baja los servicios sin `-v` (para conservar el volumen `cadena_safied`), vuelve a levantar el nodo y consulta el registro guardado:

```bash
docker compose down
docker compose up -d --wait nodo
docker compose run --rm --no-deps contrato npx hardhat run scripts/consultar.ts --network nodo
```

Para limpiar contenedores, red y volumen al terminar:

```bash
docker compose down -v
```

## Publicar la imagen en Docker Hub

```bash
docker login
docker tag registro-transacciones-safied:1.0 jdhelao/registro-transacciones-safied:1.0
docker tag registro-transacciones-safied:1.0 jdhelao/registro-transacciones-safied:latest
docker push jdhelao/registro-transacciones-safied:1.0
docker push jdhelao/registro-transacciones-safied:latest
```

## Resultados de ejecución

### Pruebas dentro del contenedor

Salida de `docker run --rm registro-transacciones-safied:1.0`:

```text
  RegistroTransaccionesSafied
    ✔ asigna como administrador a la cuenta que despliega el contrato
    ✔ registra una transaccion de Safied y valida su integridad
    ✔ emite el evento TransaccionRegistrada con los argumentos correctos
    ✔ impide registrar dos veces el mismo codigo de documento
    ✔ rechaza tipos de movimiento distintos de I o E
    ✔ rechaza huellas que no tengan 64 caracteres
    ✔ bloquea el registro desde cuentas no autorizadas
    ✔ anula una transaccion y la invalida en verificacion sin borrar su historial

  8 passing (8 nodejs)
```

### Imagen publicada en Docker Hub

Repositorio público: `https://hub.docker.com/r/jdhelao/registro-transacciones-safied` (etiquetas `1.0` y `latest`, tamaño aproximado `209.4 MB`).
