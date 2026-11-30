// ===== Lógica de Tareas + Minijuego Dino · Jhoinercraft ===== //

let tareas = []; // Arreglo principal para almacenar las misiones

// Captura de elementos del DOM
const formTarea = document.querySelector("#form-tarea");
const inputTitulo = document.querySelector("#input-titulo");
const inputDescripcion = document.querySelector("#input-descripcion");
const inputFecha = document.querySelector("#input-fecha");
const inputPrioridad = document.querySelector("#input-prioridad");
const listaTareas = document.querySelector("#lista-tareas");
const contadorTareas = document.querySelector("#contador-tareas");

// Función para buscar tarea por ID
function buscarTarea(id) {
    return tareas.find(t => t.id === id);
}

// Función para agregar una nueva tarea al arreglo
function agregarTarea(e) {
    e.preventDefault();

    const titulo = inputTitulo.value.trim();
    const descripcion = inputDescripcion.value.trim();
    const fecha = inputFecha.value;
    const prioridad = inputPrioridad.value;

    if (titulo === "" || descripcion === "") {
        alert("¡Atención aventurero! Completa el título y la descripción de la misión.");
        return;
    }

    const nuevaTarea = {
        id: Date.now(),
        titulo: titulo,
        descripcion: descripcion,
        fecha: fecha || "Sin fecha",
        prioridad: prioridad,
        completada: false
    };

    tareas.push(nuevaTarea);
    formTarea.reset();
    mostrarTareas();
}

// Función para eliminar tarea
function eliminarTarea(id) {
    tareas = tareas.filter(t => t.id !== id);
    mostrarTareas();
}

// Función para alternar estado completado
function alternarCompletada(id) {
    const tarea = buscarTarea(id);
    if (tarea) {
        tarea.completada = !tarea.completada;
        mostrarTareas();
    }
}

// Pintar lista de tareas
function mostrarTareas() {
    let html = "";

    for (const t of tareas) {
        html += `
            <li class="tarea-card prioridad-${t.prioridad.toLowerCase()} d-flex justify-content-between align-items-start">
                <div>
                    <h5 class="h6 fw-bold mb-1 text-white ${t.completada ? 'text-decoration-line-through text-muted' : ''}">${t.titulo}</h5>
                    <p class="small text-white-50 mb-2">${t.descripcion}</p>
                    <div class="d-flex gap-2">
                        <span class="badge bg-dark border text-warning small">${t.fecha}</span>
                        <span class="badge bg-secondary small">${t.prioridad}</span>
                    </div>
                </div>
                <div class="d-flex gap-1">
                    <button class="btn btn-outline-success btn-sm" type="button" onclick="alternarCompletada(${t.id})">
                        <i class="bi bi-check-lg"></i>
                    </button>
                    <button class="btn btn-outline-danger btn-sm" type="button" onclick="eliminarTarea(${t.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </li>`;
    }

    if (tareas.length === 0) {
        html = `<li class="text-center text-white-50 py-4 small">No hay misiones registradas. ¡Empieza a crear una aventura!</li>`;
    }

    listaTareas.innerHTML = html;
    contadorTareas.textContent = tareas.length;
}

// Evento del formulario
formTarea.addEventListener("submit", agregarTarea);

// ===== Lógica del Minijuego Dino Runner (Canvas 2D) ===== //
const canvas = document.querySelector("#dinoCanvas");
const ctx = canvas.getContext("2d");
const btnReiniciar = document.querySelector("#btn-reiniciar-dino");

const suelo = 205;
let dino = { x: 75, y: suelo - 50, ancho: 50, alto: 50, vy: 0, saltando: false };
let cactus = { x: canvas.width, y: suelo - 48, ancho: 30, alto: 48 };
let gravedad = 0.72;
let velocidadCactus = 7;
let puntaje = 0;
let juegoTerminado = false;
let animacionId;
let pasos = 0;

function dibujarDino() {
    const sprite = [
        "....#####.",
        "...######.",
        "...##..##.",
        "....#####.",
        "....#####.",
        ".########.",
        "########..",
        ".#######..",
        "..##.##...",
        "..##.##..."
    ];
    const pixel = 5;

    ctx.fillStyle = "#65b84c";
    sprite.forEach((fila, y) => {
        [...fila].forEach((celda, x) => {
            if (celda === "#") ctx.fillRect(dino.x + x * pixel, dino.y + y * pixel, pixel, pixel);
        });
    });
    ctx.fillStyle = "#f4f1d0";
    ctx.fillRect(dino.x + 35, dino.y + 10, 5, 5);
    ctx.fillStyle = "#172018";
    ctx.fillRect(dino.x + 38, dino.y + 10, 2, 4);
    ctx.fillStyle = "#467f38";
    if (!dino.saltando && Math.floor(pasos / 6) % 2 === 0) {
        ctx.fillRect(dino.x + 10, dino.y + 45, 10, 5);
        ctx.fillRect(dino.x + 30, dino.y + 45, 10, 5);
    } else if (!dino.saltando) {
        ctx.fillRect(dino.x + 15, dino.y + 45, 5, 5);
        ctx.fillRect(dino.x + 35, dino.y + 45, 5, 5);
    }
}

function dibujarCactus() {
    ctx.fillStyle = "#4d9b45";
    ctx.fillRect(cactus.x + 10, cactus.y, 10, cactus.alto);
    ctx.fillRect(cactus.x, cactus.y + 15, 10, 8);
    ctx.fillRect(cactus.x, cactus.y + 8, 5, 15);
    ctx.fillRect(cactus.x + 20, cactus.y + 22, 10, 8);
    ctx.fillRect(cactus.x + 25, cactus.y + 15, 5, 15);
    ctx.fillStyle = "#77bd59";
    ctx.fillRect(cactus.x + 10, cactus.y, 5, 8);
}

function actualizarJuego() {
    if (juegoTerminado) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(255, 255, 255, 0.68)";
    ctx.fillRect(100, 48, 62, 8);
    ctx.fillRect(118, 38, 48, 10);
    ctx.fillRect(610, 72, 72, 8);
    ctx.fillRect(628, 62, 50, 10);

    ctx.fillStyle = "#b9a969";
    ctx.fillRect(0, suelo, canvas.width, 4);
    ctx.fillStyle = "#637d3e";
    for (let x = -(pasos * velocidadCactus / 3) % 40; x < canvas.width; x += 40) {
        ctx.fillRect(x, suelo + 7, 22, 5);
        ctx.fillRect(x + 24, suelo + 17, 12, 4);
    }

    dino.y += dino.vy;
    dino.vy += gravedad;

    if (dino.y >= suelo - dino.alto) {
        dino.y = suelo - dino.alto;
        dino.saltando = false;
    }

    cactus.x -= velocidadCactus;
    if (cactus.x < -cactus.ancho) {
        cactus.x = canvas.width + 80 + Math.random() * 180;
        puntaje++;
        velocidadCactus = Math.min(7 + puntaje * 0.25, 12);
    }

    if (
        dino.x + 10 < cactus.x + cactus.ancho - 3 &&
        dino.x + dino.ancho - 8 > cactus.x + 3 &&
        dino.y + 8 < cactus.y + cactus.alto &&
        dino.y + dino.alto > cactus.y + 5
    ) {
        juegoTerminado = true;
        ctx.fillStyle = "rgba(8, 12, 10, 0.72)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffcc00";
        ctx.font = "bold 42px VT323, monospace";
        ctx.fillText("¡FIN DE LA PARTIDA!", canvas.width / 2, 115);
        ctx.fillStyle = "#ffffff";
        ctx.font = "24px Poppins, sans-serif";
        ctx.fillText("Haz clic o presiona ESPACIO para volver a jugar", canvas.width / 2, 155);
        return;
    }

    dibujarDino();
    dibujarCactus();

    ctx.fillStyle = "#fff";
    ctx.textAlign = "right";
    ctx.font = "22px VT323, monospace";
    ctx.fillText("PUNTOS: " + String(puntaje).padStart(4, "0"), canvas.width - 22, 30);
    pasos++;

    if (!juegoTerminado) {
        animacionId = requestAnimationFrame(actualizarJuego);
    }
}

function saltar() {
    if (juegoTerminado) {
        reiniciarJuego();
        return;
    }
    if (!dino.saltando) {
        dino.vy = -10;
        dino.saltando = true;
    }
}

function reiniciarJuego() {
    dino.y = suelo - dino.alto;
    dino.vy = 0;
    dino.saltando = false;
    cactus.x = canvas.width;
    puntaje = 0;
    velocidadCactus = 7;
    juegoTerminado = false;
    cancelAnimationFrame(animacionId);
    actualizarJuego();
}

// Eventos del juego
window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
        e.preventDefault();
        saltar();
    }
});

canvas.addEventListener("click", saltar);
if (btnReiniciar) btnReiniciar.addEventListener("click", reiniciarJuego);

// Arranque inicial
mostrarTareas();
reiniciarJuego();