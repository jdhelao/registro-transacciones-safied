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
console.log("Conectado a RegistroTransaccionesSafied en:", address);

const codigoDocumento = process.env.DOC_CODIGO ?? "3:10:13:8402";
const codigoEmpresa = BigInt(process.env.EM_CODIGO ?? "3");
const codigoBodega = BigInt(process.env.BO_CODIGO ?? "10");
const tipoMovimiento = process.env.MV_TIPO ?? "E";
const codigoResponsable = BigInt(process.env.EM_VENDEDOR ?? "14");
const hashIntegridad =
  process.env.HASH_INTEGRIDAD ??
  "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";

console.log(`\nRegistrando transaccion ${codigoDocumento} (tipo ${tipoMovimiento})...`);
const txHash = await contrato.write.registrarTransaccion([
  codigoDocumento,
  codigoEmpresa,
  codigoBodega,
  tipoMovimiento,
  codigoResponsable,
  hashIntegridad,
]);

const recibo = await publicClient.waitForTransactionReceipt({ hash: txHash });
console.log("Hash de transaccion:", txHash);
console.log(`Bloque: ${recibo.blockNumber} | Gas usado: ${recibo.gasUsed}`);

const esIntegra = await contrato.read.verificarIntegridad([
  codigoDocumento,
  hashIntegridad,
]);
const registro = await contrato.read.obtenerTransaccion([codigoDocumento]);

console.log("\nVerificacion de integridad:", esIntegra);
console.log("Datos almacenados en la blockchain:", {
  codigoDocumento,
  codigoEmpresa: registro.codigoEmpresa.toString(),
  codigoBodega: registro.codigoBodega.toString(),
  tipoMovimiento: registro.tipoMovimiento,
  codigoResponsable: registro.codigoResponsable.toString(),
  hashIntegridad: registro.hashIntegridad,
  anulada: registro.anulada,
  fechaRegistro: new Date(Number(registro.fechaRegistro) * 1000).toISOString(),
});
console.log("Total de transacciones registradas:", (await contrato.read.totalRegistradas()).toString());
