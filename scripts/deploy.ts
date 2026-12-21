import { mkdirSync, writeFileSync } from "node:fs";
import { network } from "hardhat";

const { viem } = await network.create();
const publicClient = await viem.getPublicClient();
const chainId = await publicClient.getChainId();

console.log(`Conectado al nodo blockchain con chainId ${chainId}`);
console.log("Desplegando RegistroTransaccionesSafied...");

const contrato = await viem.deployContract("RegistroTransaccionesSafied");

console.log("Contrato desplegado en:", contrato.address);
console.log("Administrador:", await contrato.read.administrador());

mkdirSync("deployments", { recursive: true });
const archivo = `deployments/${chainId}.json`;
writeFileSync(
  archivo,
  JSON.stringify(
    {
      contrato: "RegistroTransaccionesSafied",
      address: contrato.address,
      chainId,
    },
    null,
    2,
  ),
);
console.log("Direccion guardada en:", archivo);
