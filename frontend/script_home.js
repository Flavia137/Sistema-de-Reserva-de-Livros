
const API = "http://localhost:3000";

// =====================================
// DADOS DO USUÁRIO
// =====================================

const usuario = JSON.parse(
    localStorage.getItem("usuarioLogado") || "null"
);

if (!usuario || !usuario.id) {
    window.location.href = "login.html";
}

// =====================================
// ELEMENTOS DA PÁGINA
// =====================================

const welcomeTitle = document.getElementById("welcomeTitle");
const userName = document.getElementById("userName");
const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");

const booksGrid = document.getElementById("booksGrid");
const exploreGrid = document.getElementById("exploreGrid");
const myBooksGrid = document.getElementById("myBooksGrid");
const reservationsList = document.getElementById("reservationsList");

const searchInput = document.getElementById("searchInput");
const exploreSearch = document.getElementById("exploreSearch");

let livros = [];
let reservas = [];

// =====================================
// MOSTRAR DADOS DO USUÁRIO
// =====================================

if (usuario) {
    welcomeTitle.textContent = `Olá, ${usuario.nome}!`;
    userName.textContent = usuario.nome;
    profileName.textContent = usuario.nome;
    profileEmail.textContent = usuario.email;
}

// =====================================
// PROTEGER TEXTOS EXIBIDOS NA PÁGINA
// =====================================

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caractere => {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return caracteres[caractere];
    });
}

// =====================================
// MENSAGENS
// =====================================

function mostrarMensagem(elemento, mensagem) {
    if (elemento) {
        elemento.textContent = mensagem;
    }
}

// =====================================
// CARREGAR LIVROS
// =====================================

async function carregarLivros() {
    try {
        const response = await fetch(`${API}/livros`);

        if (!response.ok) {
            throw new Error("Não foi possível carregar os livros.");
        }

        livros = await response.json();

        mostrarLivros(booksGrid, livros);
        mostrarLivros(exploreGrid, livros);

        atualizarMeusLivros();

    } catch (error) {
        mostrarMensagem(
            document.getElementById("homeMessage"),
            "Erro ao carregar os livros. Verifique se o servidor está funcionando."
        );

        console.error(error);
    }
}

// =====================================
// MOSTRAR LIVROS
// =====================================

function mostrarLivros(container, lista) {
    if (!container) return;

    container.innerHTML = "";

    if (!lista || lista.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-book-open"></i>
                <p>Nenhum livro encontrado.</p>
            </div>
        `;
        return;
    }

    lista.forEach(livro => {
        const quantidade = Number(livro.quantidade);
        const disponivel = quantidade > 0;

        // Verifica se o usuário já reservou este livro
        const reservaAtiva = reservas.find(reserva =>
            Number(reserva.livro_id) === Number(livro.id) &&
            reserva.status === "ativa"
        );

        const card = document.createElement("article");
        card.className = "book-card";

        card.innerHTML = `
            <div class="book-cover">
                ${
                    livro.imagem
                    ? `<img src="${escaparHTML(livro.imagem)}" alt="Capa de ${escaparHTML(livro.titulo)}">`
                    : `<i class="fa-solid fa-book"></i>`
                }
            </div>

            <h3>${escaparHTML(livro.titulo)}</h3>

            <p class="book-author">
                ${escaparHTML(livro.autor)}
            </p>

            <p class="book-stock">
                ${
                    disponivel
                    ? `${quantidade} unidade(s) disponível(is)`
                    : "Indisponível no momento"
                }
            </p>

            ${
                reservaAtiva
                ? `
                    <button
                        class="book-button reserved-button"
                        data-cancel-reservation="${Number(reservaAtiva.reserva_id ?? reservaAtiva.id)}"
                    >
                        ✓ Reservado (Cancelar)
                    </button>
                `
                : `
                    <button
                        class="book-button"
                        data-book-id="${Number(livro.id)}"
                        ${disponivel ? "" : "disabled"}
                    >
                        ${disponivel ? "Reservar livro" : "Sem estoque"}
                    </button>
                `
            }
        `;

        container.appendChild(card);
    });
}

// =====================================
// RESERVAR LIVRO
// =====================================

async function reservarLivro(livroId) {
    try {
        const response = await fetch(`${API}/reservas`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                usuario_id: usuario.id,
                livro_id: livroId
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Não foi possível reservar o livro."
            );
        }

        alert(data.message || "Livro reservado com sucesso!");

        await carregarLivros();
        await carregarReservas();

    } catch (error) {
        alert(error.message);
    }
}

// =====================================
// CARREGAR RESERVAS DO USUÁRIO
// =====================================

async function carregarReservas() {
    try {
        const response = await fetch(
            `${API}/reservas/usuario/${usuario.id}`
        );

        if (!response.ok) {
            throw new Error("Não foi possível carregar suas reservas.");
        }

        reservas = await response.json();

        mostrarReservas();
        atualizarMeusLivros();

        // Atualiza os botões dos livros
        mostrarLivros(booksGrid, livros);
        mostrarLivros(exploreGrid, livros);

    } catch (error) {
        console.error(error);

        if (reservationsList) {
            reservationsList.innerHTML = `
                <div class="empty-state">
                    Não foi possível carregar suas reservas.
                </div>
            `;
        }
    }
}

// =====================================
// MOSTRAR MINHAS RESERVAS
// =====================================

function mostrarReservas() {
    if (!reservationsList) return;

    reservationsList.innerHTML = "";

    if (!reservas || reservas.length === 0) {
        reservationsList.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-bookmark"></i>
                <p>Você ainda não possui reservas.</p>
            </div>
        `;
        return;
    }

    reservas.forEach(reserva => {
        const reservaId = Number(
            reserva.reserva_id ?? reserva.id
        );

        const card = document.createElement("div");
        card.className = "reservation-card";

        card.innerHTML = `
            <div>
                <h3>${escaparHTML(reserva.titulo)}</h3>

                <p>
                    Autor: ${escaparHTML(reserva.autor)}
                </p>

                <p>
                    Reserva:
                    ${
                        reserva.data_reserva
                        ? new Date(reserva.data_reserva).toLocaleDateString("pt-BR")
                        : "Data não informada"
                    }
                </p>
            </div>

            <button
                class="cancel-button"
                data-reservation-id="${reservaId}"
            >
                <i class="fa-solid fa-xmark"></i>
                Cancelar reserva
            </button>
        `;

        reservationsList.appendChild(card);
    });
}

// =====================================
// MOSTRAR MEUS LIVROS
// =====================================

function atualizarMeusLivros() {
    if (!myBooksGrid) return;

    myBooksGrid.innerHTML = "";

    if (!reservas || reservas.length === 0) {
        myBooksGrid.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-book"></i>
                <p>Você ainda não reservou nenhum livro.</p>
            </div>
        `;
        return;
    }

    reservas.forEach(reserva => {
        const card = document.createElement("article");
        card.className = "book-card";

        card.innerHTML = `
            <div class="book-cover">
                ${
                    reserva.imagem
                    ? `<img src="${escaparHTML(reserva.imagem)}" alt="Capa de ${escaparHTML(reserva.titulo)}">`
                    : `<i class="fa-solid fa-book"></i>`
                }
            </div>

            <h3>${escaparHTML(reserva.titulo)}</h3>

            <p class="book-author">
                ${escaparHTML(reserva.autor)}
            </p>

            <p class="book-stock">
                Livro reservado
            </p>
        `;

        myBooksGrid.appendChild(card);
    });
}

// =====================================
// CANCELAR RESERVA
// =====================================

async function cancelarReserva(reservaId) {
    const confirmar = confirm(
        "Deseja realmente cancelar esta reserva?"
    );

    if (!confirmar) return;

    try {
        const response = await fetch(`${API}/reservas/devolver`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                reserva_id: reservaId,
                usuario_id: usuario.id
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Não foi possível cancelar a reserva."
            );
        }

        alert(data.message || "Reserva cancelada com sucesso!");

        await carregarLivros();
        await carregarReservas();

    } catch (error) {
        alert(error.message);
    }
}

// =====================================
// PESQUISAR LIVROS
// =====================================

function pesquisarLivros(valor, container) {
    const pesquisa = valor.toLowerCase().trim();

    const resultado = livros.filter(livro => {
        const titulo = String(livro.titulo || "").toLowerCase();
        const autor = String(livro.autor || "").toLowerCase();

        return (
            titulo.includes(pesquisa) ||
            autor.includes(pesquisa)
        );
    });

    mostrarLivros(container, resultado);
}

// =====================================
// EVENTOS DOS BOTÕES DOS LIVROS
// =====================================

document.addEventListener("click", function(event) {

    // Cancelar diretamente pelo botão verde
    const botaoCancelar = event.target.closest(
        "[data-cancel-reservation]"
    );

    if (botaoCancelar) {
        cancelarReserva(
            Number(botaoCancelar.dataset.cancelReservation)
        );

        return;
    }

    // Reservar pelo botão azul
    const botaoReserva = event.target.closest("[data-book-id]");

    if (botaoReserva) {
        reservarLivro(
            Number(botaoReserva.dataset.bookId)
        );

        return;
    }

    // Cancelar pela página Minhas Reservas
    const botaoCancelarLista = event.target.closest(
        "[data-reservation-id]"
    );

    if (botaoCancelarLista) {
        cancelarReserva(
            Number(botaoCancelarLista.dataset.reservationId)
        );
    }
});

// =====================================
// MENU LATERAL
// =====================================

document.querySelectorAll(".menu-item").forEach(botao => {

    botao.addEventListener("click", function() {

        const secao = this.dataset.section;

        document.querySelectorAll(".menu-item").forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");

        document.querySelectorAll(".content-section").forEach(section => {
            section.classList.add("hidden");
        });

        const secaoSelecionada = document.getElementById(
            `section-${secao}`
        );

        if (secaoSelecionada) {
            secaoSelecionada.classList.remove("hidden");
        }

        if (secao === "reservas" || secao === "livros") {
            carregarReservas();
        }
    });
});

// =====================================
// BOTÃO EXPLORAR
// =====================================

document.getElementById("exploreButton").addEventListener(
    "click",
    function() {
        document.querySelector(
            '[data-section="explorar"]'
        ).click();
    }
);

// =====================================
// BOTÃO VER TODOS
// =====================================

document.getElementById("seeAll").addEventListener(
    "click",
    function() {
        document.querySelector(
            '[data-section="explorar"]'
        ).click();
    }
);

// =====================================
// PESQUISA DA PÁGINA INICIAL
// =====================================

document.getElementById("btnSearch").addEventListener(
    "click",
    function() {
        pesquisarLivros(searchInput.value, booksGrid);
    }
);

searchInput.addEventListener("input", function() {
    pesquisarLivros(this.value, booksGrid);
});

// =====================================
// PESQUISA DA PÁGINA EXPLORAR
// =====================================

exploreSearch.addEventListener("input", function() {
    pesquisarLivros(this.value, exploreGrid);
});

// =====================================
// MENU DO PERFIL
// =====================================

document.getElementById("profileButton").addEventListener(
    "click",
    function() {
        document.getElementById("profileDropdown").classList.toggle(
            "active"
        );
    }
);

// =====================================
// SAIR DA CONTA
// =====================================

function sairDaConta() {
    const confirmar = confirm(
        "Deseja realmente sair da sua conta?"
    );

    if (confirmar) {
        localStorage.removeItem("usuarioLogado");
        window.location.href = "login.html";
    }
}

document.getElementById("btnLogout").addEventListener(
    "click",
    sairDaConta
);

document.getElementById("profileLogout").addEventListener(
    "click",
    sairDaConta
);

// =====================================
// INICIAR A PÁGINA
// =====================================

async function iniciarPagina() {
    await carregarLivros();
    await carregarReservas();
}

iniciarPagina();
