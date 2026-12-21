// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title Registro inmutable de transacciones operativas de SAFIED S.A.
/// @notice Caso practico de trazabilidad: guarda los metadatos clave y la huella criptografica
///         de cada movimiento de inventario sin exponer costos ni datos comerciales sensibles.
contract RegistroTransaccionesSafied {
    struct Transaccion {
        uint256 codigoEmpresa;
        uint256 codigoBodega;
        string tipoMovimiento;   // "I" = Ingreso, "E" = Egreso
        uint256 codigoResponsable;
        string hashIntegridad;   // Huella SHA-256 / HMAC-SHA256 de 64 caracteres hexadecimales
        uint256 fechaRegistro;
        bool anulada;
        bool existe;
    }

    address public immutable administrador;
    uint256 public totalRegistradas;

    // Clave compuesta del documento: "empresa:bodega:movimiento:documento" (ej. "3:10:13:8402")
    mapping(string => Transaccion) private transacciones;

    event TransaccionRegistrada(
        string codigoDocumento,
        uint256 codigoEmpresa,
        uint256 codigoBodega,
        string tipoMovimiento,
        uint256 codigoResponsable
    );

    event TransaccionAnulada(string codigoDocumento, string motivo);

    modifier soloAdministrador() {
        require(msg.sender == administrador, "Solo el administrador puede ejecutar esta accion");
        _;
    }

    constructor() {
        administrador = msg.sender;
    }

    /// @notice Registra una nueva transaccion de inventario con su huella de integridad.
    function registrarTransaccion(
        string calldata codigoDocumento,
        uint256 codigoEmpresa,
        uint256 codigoBodega,
        string calldata tipoMovimiento,
        uint256 codigoResponsable,
        string calldata hashIntegridad
    ) external soloAdministrador {
        require(bytes(codigoDocumento).length > 0, "El codigo de documento es obligatorio");
        require(!transacciones[codigoDocumento].existe, "La transaccion ya esta registrada");
        require(codigoEmpresa > 0, "Codigo de empresa invalido");
        require(codigoBodega > 0, "Codigo de bodega invalido");
        require(
            keccak256(bytes(tipoMovimiento)) == keccak256(bytes("I")) ||
                keccak256(bytes(tipoMovimiento)) == keccak256(bytes("E")),
            "Tipo de movimiento debe ser I o E"
        );
        require(codigoResponsable > 0, "El codigo del responsable es obligatorio");
        require(bytes(hashIntegridad).length == 64, "El hash debe tener 64 caracteres");

        transacciones[codigoDocumento] = Transaccion({
            codigoEmpresa: codigoEmpresa,
            codigoBodega: codigoBodega,
            tipoMovimiento: tipoMovimiento,
            codigoResponsable: codigoResponsable,
            hashIntegridad: hashIntegridad,
            fechaRegistro: block.timestamp,
            anulada: false,
            existe: true
        });

        totalRegistradas += 1;

        emit TransaccionRegistrada(
            codigoDocumento,
            codigoEmpresa,
            codigoBodega,
            tipoMovimiento,
            codigoResponsable
        );
    }

    /// @notice Marca una transaccion registrada como anulada sin borrar su rastro historico.
    function anularTransaccion(
        string calldata codigoDocumento,
        string calldata motivo
    ) external soloAdministrador {
        require(transacciones[codigoDocumento].existe, "La transaccion no existe");
        require(!transacciones[codigoDocumento].anulada, "La transaccion ya fue anulada");
        require(bytes(motivo).length > 0, "Debe indicar un motivo de anulacion");

        transacciones[codigoDocumento].anulada = true;

        emit TransaccionAnulada(codigoDocumento, motivo);
    }

    /// @notice Compara una huella recalculada contra la huella almacenada en la blockchain.
    function verificarIntegridad(
        string calldata codigoDocumento,
        string calldata hashRecalculado
    ) external view returns (bool) {
        Transaccion memory txGuardada = transacciones[codigoDocumento];
        if (!txGuardada.existe || txGuardada.anulada) {
            return false;
        }
        return
            keccak256(bytes(txGuardada.hashIntegridad)) ==
            keccak256(bytes(hashRecalculado));
    }

    /// @notice Devuelve todos los datos almacenados de una transaccion registrada.
    function obtenerTransaccion(
        string calldata codigoDocumento
    ) external view returns (Transaccion memory) {
        require(transacciones[codigoDocumento].existe, "La transaccion no existe");
        return transacciones[codigoDocumento];
    }
}
