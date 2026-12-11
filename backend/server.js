const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const usuariosRoutes = require("./routes/usuarios");
const livrosRoutes = require("./routes/livros");
const reservasRoutes = require("./routes/reservas");

app.use("/usuarios", usuariosRoutes);
app.use("/livros", livrosRoutes);
app.use("/reservas", reservasRoutes);

app.get("/", (req, res) => {
    res.json({
        message: "API ReserveBook funcionando!"
    });
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
