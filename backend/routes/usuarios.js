const express = require("express");
const router = express.Router();
const db = require("../db");

// CADASTRO
router.post("/cadastro", (req, res) => {
    const { nome, email, senha } = req.body;

    if (!nome || !email || !senha) {
        return res.status(400).json({
            message: "Preencha todos os campos."
        });
    }

    if (senha.length < 6) {
        return res.status(400).json({
            message: "A senha deve ter pelo menos 6 caracteres."
        });
    }

    const sql = `
        INSERT INTO usuarios (nome, email, senha)
        VALUES (?, ?, ?)
    `;

    db.query(
        sql,
        [nome.trim(), email.trim().toLowerCase(), senha],
        (err, result) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        message: "Este e-mail já está cadastrado."
                    });
                }

                console.error(err);

                return res.status(500).json({
                    message: "Erro ao cadastrar usuário."
                });
            }

            res.status(201).json({
                message: "Usuário criado com sucesso!",
                id: result.insertId
            });
        }
    );
});

// LOGIN
router.post("/login", (req, res) => {
    const { email, senha } = req.body;

    if (!email || !senha) {
        return res.status(400).json({
            message: "Informe o e-mail e a senha."
        });
    }

    const sql = `
        SELECT id, nome, email
        FROM usuarios
        WHERE email = ? AND senha = ?
    `;

    db.query(
        sql,
        [email.trim().toLowerCase(), senha],
        (err, result) => {
            if (err) {
                console.error(err);

                return res.status(500).json({
                    message: "Erro ao realizar login."
                });
            }

            if (result.length === 0) {
                return res.status(401).json({
                    message: "E-mail ou senha incorretos."
                });
            }

            res.json(result[0]);
        }
    );
});

// EXPORTAÇÃO DAS ROTAS
module.exports = router;
