const express = require("express");
const router = express.Router();
const db = require("../db");

// =====================================
// LISTAR RESERVAS DO USUÁRIO
// =====================================

router.get("/usuario/:usuario_id", (req, res) => {
    const usuarioId = Number(req.params.usuario_id);

    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
        return res.status(400).json({
            message: "Usuário inválido."
        });
    }

    const sql = `
        SELECT
            reservas.id AS reserva_id,
            reservas.livro_id,
            livros.titulo,
            livros.autor,
            livros.quantidade,
            reservas.data_reserva,
            reservas.status
        FROM reservas
        INNER JOIN livros
            ON reservas.livro_id = livros.id
        WHERE reservas.usuario_id = ?
          AND reservas.status = 'ativa'
        ORDER BY reservas.data_reserva DESC
    `;

    db.query(sql, [usuarioId], (err, resultado) => {
        if (err) {
            console.error(err);

            return res.status(500).json({
                message: "Erro ao buscar reservas."
            });
        }

        res.json(resultado);
    });
});

// =====================================
// RESERVAR LIVRO
// =====================================

router.post("/", (req, res) => {
    const usuarioId = Number(req.body.usuario_id);
    const livroId = Number(req.body.livro_id);

    if (
        !Number.isInteger(usuarioId) || usuarioId <= 0 ||
        !Number.isInteger(livroId) || livroId <= 0
    ) {
        return res.status(400).json({
            message: "Informe um usuário e um livro válidos."
        });
    }

    db.getConnection((err, connection) => {
        if (err) {
            console.error(err);

            return res.status(500).json({
                message: "Erro ao conectar ao banco."
            });
        }

        connection.beginTransaction(err => {
            if (err) {
                connection.release();

                return res.status(500).json({
                    message: "Erro ao iniciar reserva."
                });
            }

            // Verificar e bloquear estoque
            const verificarLivro = `
                SELECT quantidade
                FROM livros
                WHERE id = ?
                FOR UPDATE
            `;

            connection.query(
                verificarLivro,
                [livroId],
                (err, livros) => {

                    if (err) {
                        return connection.rollback(() => {
                            connection.release();

                            res.status(500).json({
                                message: "Erro ao verificar estoque."
                            });
                        });
                    }

                    if (livros.length === 0) {
                        return connection.rollback(() => {
                            connection.release();

                            res.status(404).json({
                                message: "Livro não encontrado."
                            });
                        });
                    }

                    if (livros[0].quantidade <= 0) {
                        return connection.rollback(() => {
                            connection.release();

                            res.status(400).json({
                                message: "Sem estoque disponível."
                            });
                        });
                    }

                    // Verificar usuário
                    connection.query(
                        "SELECT id FROM usuarios WHERE id = ?",
                        [usuarioId],
                        (err, usuarios) => {

                            if (err || usuarios.length === 0) {
                                return connection.rollback(() => {
                                    connection.release();

                                    res.status(err ? 500 : 404).json({
                                        message: err
                                            ? "Erro ao verificar usuário."
                                            : "Usuário não encontrado."
                                    });
                                });
                            }

                            // Registrar reserva
                            const inserirReserva = `
                                INSERT INTO reservas
                                (usuario_id, livro_id, status)
                                VALUES (?, ?, 'ativa')
                            `;

                            connection.query(
                                inserirReserva,
                                [usuarioId, livroId],
                                (err, resultado) => {

                                    if (err) {
                                        return connection.rollback(() => {
                                            connection.release();

                                            console.error(err);

                                            res.status(500).json({
                                                message: "Erro ao registrar reserva."
                                            });
                                        });
                                    }

                                    // Diminuir estoque
                                    const atualizarEstoque = `
                                        UPDATE livros
                                        SET quantidade = quantidade - 1
                                        WHERE id = ?
                                          AND quantidade > 0
                                    `;

                                    connection.query(
                                        atualizarEstoque,
                                        [livroId],
                                        (err, atualizacao) => {

                                            if (
                                                err ||
                                                atualizacao.affectedRows !== 1
                                            ) {
                                                return connection.rollback(() => {
                                                    connection.release();

                                                    res.status(500).json({
                                                        message: "Erro ao atualizar estoque."
                                                    });
                                                });
                                            }

                                            connection.commit(err => {

                                                if (err) {
                                                    return connection.rollback(() => {
                                                        connection.release();

                                                        res.status(500).json({
                                                            message: "Erro ao confirmar reserva."
                                                        });
                                                    });
                                                }

                                                connection.release();

                                                res.status(201).json({
                                                    message: "Livro reservado com sucesso!",
                                                    reserva_id: resultado.insertId
                                                });
                                            });
                                        }
                                    );
                                }
                            );
                        }
                    );
                }
            );
        });
    });
});

// =====================================
// CANCELAR RESERVA
// =====================================

router.post("/devolver", (req, res) => {
    const reservaId = Number(req.body.reserva_id);
    const usuarioId = Number(req.body.usuario_id);

    if (
        !Number.isInteger(reservaId) || reservaId <= 0 ||
        !Number.isInteger(usuarioId) || usuarioId <= 0
    ) {
        return res.status(400).json({
            message: "Informe uma reserva e um usuário válidos."
        });
    }

    db.getConnection((err, connection) => {
        if (err) {
            return res.status(500).json({
                message: "Erro ao conectar ao banco."
            });
        }

        connection.beginTransaction(err => {
            if (err) {
                connection.release();

                return res.status(500).json({
                    message: "Erro ao iniciar cancelamento."
                });
            }

            const buscarReserva = `
                SELECT id, livro_id
                FROM reservas
                WHERE id = ?
                  AND usuario_id = ?
                  AND status = 'ativa'
                FOR UPDATE
            `;

            connection.query(
                buscarReserva,
                [reservaId, usuarioId],
                (err, reservas) => {

                    if (err) {
                        return connection.rollback(() => {
                            connection.release();

                            res.status(500).json({
                                message: "Erro ao buscar reserva."
                            });
                        });
                    }

                    if (reservas.length === 0) {
                        return connection.rollback(() => {
                            connection.release();

                            res.status(404).json({
                                message: "Reserva não encontrada ou já cancelada."
                            });
                        });
                    }

                    const livroId = reservas[0].livro_id;

                    const cancelar = `
                        UPDATE reservas
                        SET status = 'cancelada'
                        WHERE id = ?
                          AND usuario_id = ?
                          AND status = 'ativa'
                    `;

                    connection.query(
                        cancelar,
                        [reservaId, usuarioId],
                        (err, resultado) => {

                            if (err || resultado.affectedRows !== 1) {
                                return connection.rollback(() => {
                                    connection.release();

                                    res.status(500).json({
                                        message: "Erro ao cancelar reserva."
                                    });
                                });
                            }

                            const devolverEstoque = `
                                UPDATE livros
                                SET quantidade = quantidade + 1
                                WHERE id = ?
                            `;

                            connection.query(
                                devolverEstoque,
                                [livroId],
                                (err, atualizacao) => {

                                    if (
                                        err ||
                                        atualizacao.affectedRows !== 1
                                    ) {
                                        return connection.rollback(() => {
                                            connection.release();

                                            res.status(500).json({
                                                message: "Erro ao devolver estoque."
                                            });
                                        });
                                    }

                                    connection.commit(err => {

                                        if (err) {
                                            return connection.rollback(() => {
                                                connection.release();

                                                res.status(500).json({
                                                    message: "Erro ao confirmar cancelamento."
                                                });
                                            });
                                        }

                                        connection.release();

                                        res.json({
                                            message: "Reserva cancelada e estoque atualizado!"
                                        });
                                    });
                                }
                            );
                        }
                    );
                }
            );
        });
    });
});

module.exports = router;
