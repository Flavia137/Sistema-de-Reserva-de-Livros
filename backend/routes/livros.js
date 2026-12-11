
const express = require("express");
const router = express.Router();
const db = require("../db");

// LISTAR LIVROS ATIVOS
router.get("/", (req, res) => {
    const sql = `
        SELECT
            id,
            titulo,
            autor,
            categoria,
            quantidade,
            imagem
        FROM livros
        WHERE ativo = 1
        ORDER BY titulo ASC
    `;

    db.query(sql, (err, resultado) => {
        if (err) {
            console.error("Erro ao buscar livros:", err);

            return res.status(500).json({
                message: "Erro ao buscar livros."
            });
        }

        res.json(resultado);
    });
});

module.exports = router;

