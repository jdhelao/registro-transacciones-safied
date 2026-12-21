import { existsSync, readFileSync } from "node:fs";
import { network } from "hardhat";

const { viem } = await network.create();
const publicClient = await viem.getPublicClient();
const chainId = await publicClient.getChainId();

const archivo = `deployments/${chainId}.json`;
if (!existsSync(archivo)) {
  throw new Error(`No existe ${archivo}. Ejecuta primero scripts/deploy.ts`);
}
const { address } = JSON.parse(readFileSync(archivo, "utf8"));

const contrato = await viem.getContractAt("RegistroTransaccionesSafied", address);
const codigoDocumento = process.env.DOC_CODIGO ?? "3:10:13:8402";
const hashEsperado =
  process.env.HASH_INTEGRIDAD ??
  "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";

console.log("Consultando contrato persistido en:", address);
const registro = await contrato.read.obtenerTransaccion([codigoDocumento]);
const esIntegra = await contrato.read.verificarIntegridad([
  codigoDocumento,
  hashEsperado,
]);

console.log("Transaccion recuperada tras reinicio:", {
  codigoDocumento,
  codigoEmpresa: registro.codigoEmpresa.toString(),
  codigoBodega: registro.codigoBodega.toString(),
  tipoMovimiento: registro.tipoMovimiento,
  codigoResponsable: registro.codigoResponsable.toString(),
  hashIntegridad: registro.hashIntegridad,
  anulada: registro.anulada,
  fechaRegistro: new Date(Number(registro.fechaRegistro) * 1000).toISOString(),
});
console.log("Integridad verificada:", esIntegra);
console.log("Total acumulado en blockchain:", (await contrato.read.totalRegistradas()).toString());
