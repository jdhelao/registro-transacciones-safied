import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";

describe("RegistroTransaccionesSafied", async function () {
  const { viem } = await network.create();
  const [administrador, usuarioExterno] = await viem.getWalletClients();

  const HASH_VALIDO =
    "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";
  const HASH_ALTERADO =
    "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff";

  async function desplegar() {
    return viem.deployContract("RegistroTransaccionesSafied");
  }

  it("asigna como administrador a la cuenta que despliega el contrato", async function () {
    const contrato = await desplegar();
    assert.equal(
      (await contrato.read.administrador()).toLowerCase(),
      administrador.account.address.toLowerCase(),
    );
  });

  it("registra una transaccion de Safied y valida su integridad", async function () {
    const contrato = await desplegar();

    await contrato.write.registrarTransaccion([
      "3:10:13:8402",
      3n,
      10n,
      "E",
      14n,
      HASH_VALIDO,
    ]);

    assert.equal(await contrato.read.totalRegistradas(), 1n);
    assert.equal(
      await contrato.read.verificarIntegridad(["3:10:13:8402", HASH_VALIDO]),
      true,
    );
    assert.equal(
      await contrato.read.verificarIntegridad(["3:10:13:8402", HASH_ALTERADO]),
      false,
    );

    const tx = await contrato.read.obtenerTransaccion(["3:10:13:8402"]);
    assert.equal(tx.codigoEmpresa, 3n);
    assert.equal(tx.codigoBodega, 10n);
    assert.equal(tx.tipoMovimiento, "E");
    assert.equal(tx.codigoResponsable, 14n);
    assert.equal(tx.anulada, false);
  });

  it("emite el evento TransaccionRegistrada con los argumentos correctos", async function () {
    const contrato = await desplegar();

    await viem.assertions.emitWithArgs(
      contrato.write.registrarTransaccion([
        "3:2:23:8402",
        3n,
        2n,
        "I",
        14n,
        HASH_VALIDO,
      ]),
      contrato,
      "TransaccionRegistrada",
      ["3:2:23:8402", 3n, 2n, "I", 14n],
    );
  });

  it("impide registrar dos veces el mismo codigo de documento", async function () {
    const contrato = await desplegar();
    await contrato.write.registrarTransaccion([
      "3:10:13:8402",
      3n,
      10n,
      "E",
      14n,
      HASH_VALIDO,
    ]);

    await viem.assertions.revertWith(
      contrato.write.registrarTransaccion([
        "3:10:13:8402",
        3n,
        10n,
        "E",
        14n,
        HASH_VALIDO,
      ]),
      "La transaccion ya esta registrada",
    );
  });

  it("rechaza tipos de movimiento distintos de I o E", async function () {
    const contrato = await desplegar();

    await viem.assertions.revertWith(
      contrato.write.registrarTransaccion([
        "3:10:13:8403",
        3n,
        10n,
        "X",
        14n,
        HASH_VALIDO,
      ]),
      "Tipo de movimiento debe ser I o E",
    );
  });

  it("rechaza huellas que no tengan 64 caracteres", async function () {
    const contrato = await desplegar();

    await viem.assertions.revertWith(
      contrato.write.registrarTransaccion([
        "3:10:13:8404",
        3n,
        10n,
        "E",
        14n,
        "hash_incompleto",
      ]),
      "El hash debe tener 64 caracteres",
    );
  });

  it("bloquea el registro desde cuentas no autorizadas", async function () {
    const contrato = await desplegar();

    await viem.assertions.revertWith(
      contrato.write.registrarTransaccion(
        ["3:10:13:8405", 3n, 10n, "E", 14n, HASH_VALIDO],
        { account: usuarioExterno.account },
      ),
      "Solo el administrador puede ejecutar esta accion",
    );
  });

  it("anula una transaccion y la invalida en verificacion sin borrar su historial", async function () {
    const contrato = await desplegar();
    await contrato.write.registrarTransaccion([
      "3:10:13:8406",
      3n,
      10n,
      "E",
      14n,
      HASH_VALIDO,
    ]);

    await viem.assertions.emitWithArgs(
      contrato.write.anularTransaccion(["3:10:13:8406", "Error de digitacion"]),
      contrato,
      "TransaccionAnulada",
      ["3:10:13:8406", "Error de digitacion"],
    );

    assert.equal(
      await contrato.read.verificarIntegridad(["3:10:13:8406", HASH_VALIDO]),
      false,
    );
    const tx = await contrato.read.obtenerTransaccion(["3:10:13:8406"]);
    assert.equal(tx.anulada, true);
  });
});
