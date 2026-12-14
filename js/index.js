// ===== Lógica Principal + Relax Minecraft + Clics MC + Spotify + Dino · Jhoinercraft ===== //

const taskManager = new TaskManager();

const formTarea = document.querySelector("#form-tarea");
const inputTitulo = document.querySelector("#input-titulo");
const inputDescripcion = document.querySelector("#input-descripcion");
const inputFecha = document.querySelector("#input-fecha");
const inputPrioridad = document.querySelector("#input-prioridad");
const inputEstado = document.querySelector("#input-estado");
const btnCrearMision = document.querySelector("#btn-crear-mision");
const listaTareas = document.querySelector("#lista-tareas");
const alertaValidacion = document.querySelector("#alerta-validacion");
const mensajeValidacion = document.querySelector("#mensaje-validacion");
const buscador = document.querySelector("#buscador");
const filtrosContainer = document.querySelector("#filtros-misiones");
const menuLinks = document.querySelectorAll(".nav-link[data-menu-item]");
const toastElemento = document.querySelector("#toast-notificacion");
const toastMensaje = document.querySelector("#toast-mensaje");

// Elementos del panel lateral: Relax Minecraft + Spotify
const btnAmbient1 = document.querySelector("#btn-ambient-1");
const btnAmbient2 = document.querySelector("#btn-ambient-2");
const btnToggleAmbient = document.querySelector("#btn-toggle-ambient");
const btnToggleSfx = document.querySelector("#btn-toggle-sfx");
const rangoVolumenAmbient = document.querySelector("#rango-volumen-ambient");
const valorVolumenAmbient = document.querySelector("#valor-volumen-ambient");

const formSpotify = document.querySelector("#form-spotify");
const inputSpotifyUrl = document.querySelector("#input-spotify-url");
const spotifyIframe = document.querySelector("#spotify-iframe");
const btnSpotifyReset = document.querySelector("#btn-spotify-reset");

const SPOTIFY_STORAGE_KEY = "jhoinercraft_spotify_embed_url";
const SFX_STORAGE_KEY = "jhoinercraft_sfx_enabled";
const SPOTIFY_DEFAULT_EMBED = "https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO?utm_source=generator&theme=0";

let filtroActual = "todas";
let menuActual = "inicio";

// ===== Motor de Audio: Relax tipo Minecraft (con filtro cálido + eco) y Clic MC ===== //
// Cada paso incluye: { acordes: [frecuencias], melodia: frecuencia | null, pausaMs: duración hasta el siguiente paso }
const RELAX_PRESETS = {
    pradera: [
        // Inspirado en la calma abierta de "Sweden" (Fmaj7 -> C/E -> Dm7 -> Bbmaj7 -> C)
        { acordes: [174.61, 261.63, 329.63], melodia: 523.25, pausaMs: 3400 },
        { acordes: [164.81, 261.63, 392.0], melodia: 493.88, pausaMs: 3600 },
        { acordes: [146.83, 220.0, 261.63], melodia: 440.0, pausaMs: 3500 },
        { acordes: [233.08, 293.66, 349.23], melodia: 392.0, pausaMs: 3800 },
        { acordes: [130.81, 261.63, 329.63], melodia: null, pausaMs: 2800 },
        { acordes: [174.61, 261.63, 349.23], melodia: 587.33, pausaMs: 3600 },
        { acordes: [164.81, 246.94, 392.0], melodia: 523.25, pausaMs: 3900 }
    ],
    estrellas: [
        // Inspirado en la atmósfera flotante de "Subwoofer Lullaby" (Cmaj7 -> Am7 -> Fmaj7 -> G6)
        { acordes: [130.81, 246.94, 293.66], melodia: 392.0, pausaMs: 3700 },
        { acordes: [110.0, 196.0, 261.63], melodia: 329.63, pausaMs: 3500 },
        { acordes: [174.61, 261.63, 329.63], melodia: null, pausaMs: 2900 },
        { acordes: [196.0, 293.66, 329.63], melodia: 440.0, pausaMs: 3600 },
        { acordes: [130.81, 196.0, 246.94], melodia: 392.0, pausaMs: 4000 }
    ]
};

let presetActual = "pradera";
let audioCtx = null;
let masterGain = null;
let filtroCalido = null;
let delayNode = null;
let delayFeedback = null;
let timerPaso = null;
let indicePaso = 0;
let ambienteSonando = false;
let sfxActivos = localStorage.getItem(SFX_STORAGE_KEY) !== "false";

function asegurarAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!audioCtx) {
        audioCtx = new AudioContextClass();

        // Filtro pasa-bajos cálido para evitar brillos duros
        filtroCalido = audioCtx.createBiquadFilter();
        filtroCalido.type = "lowpass";
        filtroCalido.frequency.setValueAtTime(1150, audioCtx.currentTime);
        filtroCalido.Q.setValueAtTime(0.7, audioCtx.currentTime);

        // Eco / espacio ambiental suave estilo campo abierto
        delayNode = audioCtx.createDelay(2.0);
        delayNode.delayTime.setValueAtTime(0.42, audioCtx.currentTime);

        delayFeedback = audioCtx.createGain();
        delayFeedback.gain.setValueAtTime(0.26, audioCtx.currentTime);

        masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(obtenerVolumenNormalizado(), audioCtx.currentTime);

        filtroCalido.connect(masterGain);
        filtroCalido.connect(delayNode);
        delayNode.connect(delayFeedback);
        delayFeedback.connect(delayNode);
        delayFeedback.connect(masterGain);

        masterGain.connect(audioCtx.destination);
    }

    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }

    return audioCtx;
}

function reproducirClickMinecraft() {
    if (!sfxActivos) return;
    const ctxAudio = asegurarAudioContext();
    if (!ctxAudio) return;

    const ahora = ctxAudio.currentTime;
    const osc = ctxAudio.createOscillator();
    const clickGain = ctxAudio.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(1120, ahora);
    osc.frequency.exponentialRampToValueAtTime(510, ahora + 0.032);

    clickGain.gain.setValueAtTime(0.14, ahora);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, ahora + 0.035);

    osc.connect(clickGain);
    clickGain.connect(ctxAudio.destination);

    osc.start(ahora);
    osc.stop(ahora + 0.038);
}

function actualizarBotonSfx() {
    if (!btnToggleSfx) return;
    btnToggleSfx.innerHTML = sfxActivos
        ? '<i class="bi bi-volume-up-fill me-1"></i>Clics MC'
        : '<i class="bi bi-volume-mute-fill me-1"></i>Sin clic';
    btnToggleSfx.classList.toggle("btn-outline-warning", sfxActivos);
    btnToggleSfx.classList.toggle("btn-outline-secondary", !sfxActivos);
}

function actualizarBotonesPreset() {
    if (btnAmbient1) btnAmbient1.classList.toggle("active", presetActual === "pradera");
    if (btnAmbient2) btnAmbient2.classList.toggle("active", presetActual === "estrellas");
}

function actualizarBotonPlayAmbient() {
    if (!btnToggleAmbient) return;
    btnToggleAmbient.innerHTML = ambienteSonando
        ? '<i class="bi bi-pause-fill me-1"></i> Pausar relax'
        : '<i class="bi bi-play-fill me-1"></i> Reproducir relax';
}

function obtenerVolumenNormalizado() {
    const val = rangoVolumenAmbient ? Number(rangoVolumenAmbient.value) : 65;
    return Math.max(0, Math.min(1, val / 100)) * 0.34;
}

function dispararVozRelax(frecuencia, duracion, amplitud, tipo = "sine", retraso = 0) {
    if (!audioCtx || !filtroCalido || !ambienteSonando) return;

    const inicio = audioCtx.currentTime + retraso;
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();

    osc.type = tipo;
    osc.frequency.setValueAtTime(frecuencia, inicio);

    // Ataque suave y caída larga para sensación relajante de piano/pad
    env.gain.setValueAtTime(0.0001, inicio);
    env.gain.linearRampToValueAtTime(amplitud, inicio + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);

    osc.connect(env);
    env.connect(filtroCalido);

    osc.start(inicio);
    osc.stop(inicio + duracion + 0.05);
}

function ejecutarPasoRelax() {
    if (!ambienteSonando) return;
    const secuencia = RELAX_PRESETS[presetActual] || RELAX_PRESETS.pradera;
    const paso = secuencia[indicePaso % secuencia.length];

    // Acorde cálido y pausado
    paso.acordes.forEach((freq, idx) => {
        const amp = idx === 0 ? 0.38 : 0.24;
        dispararVozRelax(freq, 4.4, amp, "sine", idx * 0.14);
    });

    // Nota melódica suave ligeramente desplazada para dar aire de melodía
    if (paso.melodia) {
        dispararVozRelax(paso.melodia, 3.6, 0.28, "triangle", 0.95);
    }

    indicePaso++;
    clearTimeout(timerPaso);
    timerPaso = setTimeout(ejecutarPasoRelax, paso.pausaMs);
}

function iniciarAmbiente() {
    const ctxAudio = asegurarAudioContext();
    if (!ctxAudio || !masterGain) return;

    masterGain.gain.setTargetAtTime(obtenerVolumenNormalizado(), ctxAudio.currentTime, 0.08);
    ambienteSonando = true;
    actualizarBotonesPreset();
    actualizarBotonPlayAmbient();

    clearTimeout(timerPaso);
    ejecutarPasoRelax();
}

function detenerAmbiente() {
    ambienteSonando = false;
    clearTimeout(timerPaso);
    actualizarBotonPlayAmbient();
}

// Sonido de clic Minecraft en botones y enlaces
document.addEventListener("click", (event) => {
    const disparador = event.target.closest("button, .nav-link, .navbar-brand");
    if (!disparador || disparador.id === "btn-toggle-sfx") return;
    reproducirClickMinecraft();
});

if (btnToggleSfx) {
    btnToggleSfx.addEventListener("click", () => {
        sfxActivos = !sfxActivos;
        localStorage.setItem(SFX_STORAGE_KEY, String(sfxActivos));
        actualizarBotonSfx();
        if (sfxActivos) {
            reproducirClickMinecraft();
        }
    });
}

if (btnAmbient1) {
    btnAmbient1.addEventListener("click", () => {
        presetActual = "pradera";
        indicePaso = 0;
        iniciarAmbiente();
    });
}

if (btnAmbient2) {
    btnAmbient2.addEventListener("click", () => {
        presetActual = "estrellas";
        indicePaso = 0;
        iniciarAmbiente();
    });
}

if (btnToggleAmbient) {
    btnToggleAmbient.addEventListener("click", () => {
        if (ambienteSonando) {
            detenerAmbiente();
        } else {
            iniciarAmbiente();
        }
    });
}

if (rangoVolumenAmbient) {
    rangoVolumenAmbient.addEventListener("input", () => {
        if (valorVolumenAmbient) {
            valorVolumenAmbient.textContent = `${rangoVolumenAmbient.value}%`;
        }
        if (masterGain && audioCtx) {
            masterGain.gain.setTargetAtTime(obtenerVolumenNormalizado(), audioCtx.currentTime, 0.05);
        }
    });
}

// ===== Spotify Embed ===== //
function mostrarToast(texto, tipo = "warning") {
    if (!toastElemento || !toastMensaje || typeof bootstrap === "undefined") return;

    toastElemento.classList.remove("border-warning", "border-success", "border-danger");
    toastElemento.classList.add(`border-${tipo}`);
    toastMensaje.textContent = texto;

    const instanciaToast = bootstrap.Toast.getOrCreateInstance(toastElemento, { delay: 2800 });
    instanciaToast.show();
}

function convertirAEmbedSpotify(urlTexto) {
    try {
        const parsed = new URL(urlTexto.trim());
        if (parsed.hostname !== "open.spotify.com") return null;

        const segmentos = parsed.pathname.split("/").filter(Boolean);
        const tiposPermitidos = new Set(["playlist", "album", "track", "episode", "show"]);
        const indiceTipo = segmentos.findIndex((seg) => tiposPermitidos.has(seg));

        if (indiceTipo === -1 || !segmentos[indiceTipo + 1]) return null;

        const tipo = segmentos[indiceTipo];
        const id = segmentos[indiceTipo + 1];
        return `https://open.spotify.com/embed/${tipo}/${encodeURIComponent(id)}?utm_source=generator&theme=0`;
    } catch {
        return null;
    }
}

function inicializarSpotify() {
    if (!spotifyIframe) return;
    const guardado = localStorage.getItem(SPOTIFY_STORAGE_KEY);
    if (guardado) {
        spotifyIframe.src = guardado;
    }
}

if (formSpotify) {
    formSpotify.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!inputSpotifyUrl || !spotifyIframe) return;

        const embedUrl = convertirAEmbedSpotify(inputSpotifyUrl.value);
        if (!embedUrl) {
            mostrarToast("Pega un enlace válido de Spotify (playlist, álbum o canción).", "danger");
            return;
        }

        spotifyIframe.src = embedUrl;
        localStorage.setItem(SPOTIFY_STORAGE_KEY, embedUrl);
        inputSpotifyUrl.value = "";
        mostrarToast("Playlist de Spotify cargada.", "success");
    });
}

if (btnSpotifyReset) {
    btnSpotifyReset.addEventListener("click", () => {
        if (!spotifyIframe) return;
        spotifyIframe.src = SPOTIFY_DEFAULT_EMBED;
        localStorage.removeItem(SPOTIFY_STORAGE_KEY);
        mostrarToast("Restaurada la playlist por defecto.", "warning");
    });
}

// ===== Misiones y Filtros ===== //
function actualizarVista(filtro, menuItem) {
    filtroActual = filtro || "todas";
    menuActual = menuItem || "misiones";

    if (filtrosContainer) {
        filtrosContainer.querySelectorAll("button[data-filtro]").forEach((boton) => {
            boton.classList.toggle("active", boton.dataset.filtro === filtroActual);
        });
    }

    menuLinks.forEach((link) => {
        link.classList.toggle("active", link.dataset.menuItem === menuActual);
    });

    taskManager.render(filtroActual, buscador ? buscador.value : "");
}

function mostrarErrorValidacion(texto) {
    if (!alertaValidacion || !mensajeValidacion) return;
    mensajeValidacion.textContent = texto;
    alertaValidacion.classList.remove("d-none");
}

function ocultarErrorValidacion() {
    if (!alertaValidacion) return;
    alertaValidacion.classList.add("d-none");
}

function validFormFieldInput(data) {
    if (!data.name || data.name.trim() === "") {
        return { valido: false, mensaje: "¡Atención aventurero! Escribe el título de la misión." };
    }
    if (!data.description || data.description.trim() === "") {
        return { valido: false, mensaje: "¡Atención aventurero! Agrega una descripción para la misión." };
    }
    if (!data.dueDate) {
        return { valido: false, mensaje: "¡Atención aventurero! Selecciona la fecha de entrega." };
    }
    if (!data.status) {
        return { valido: false, mensaje: "¡Atención aventurero! Selecciona el estado de la misión." };
    }
    return { valido: true, mensaje: "" };
}

function establecerCargandoCreacion(cargando) {
    if (!btnCrearMision) return;
    btnCrearMision.disabled = cargando;
    btnCrearMision.innerHTML = cargando
        ? '<span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span> Guardando...'
        : '<i class="bi bi-plus-circle me-1"></i> Craft Misión';
}

async function agregarTarea(event) {
    event.preventDefault();

    const datosFormulario = {
        name: inputTitulo.value.trim(),
        description: inputDescripcion.value.trim(),
        dueDate: inputFecha.value,
        priority: inputPrioridad.value,
        status: inputEstado.value
    };

    const validacion = validFormFieldInput(datosFormulario);
    if (!validacion.valido) {
        mostrarErrorValidacion(validacion.mensaje);
        return;
    }

    ocultarErrorValidacion();
    establecerCargandoCreacion(true);

    try {
        await taskManager.addTask(
            datosFormulario.name,
            datosFormulario.description,
            datosFormulario.dueDate,
            datosFormulario.priority,
            datosFormulario.status
        );
        taskManager.render(filtroActual, buscador ? buscador.value : "");
        formTarea.reset();
        if (inputEstado) {
            inputEstado.value = "PORHACER";
        }
        mostrarToast("Misión creada y guardada en el servidor.", "success");
    } catch (error) {
        mostrarErrorValidacion("No se pudo guardar la misión en el servidor. Intenta de nuevo en unos segundos.");
        mostrarToast("Error al conectar con el servidor.", "danger");
        console.error(error);
    } finally {
        establecerCargandoCreacion(false);
    }
}

if (formTarea) {
    formTarea.addEventListener("submit", agregarTarea);
}

if (listaTareas) {
    listaTareas.addEventListener("click", async (event) => {
        const botonReset = event.target.closest("#btn-limpiar-filtros");
        if (botonReset) {
            if (buscador) {
                buscador.value = "";
            }
            actualizarVista("todas", "misiones");
            return;
        }

        const botonCompletar = event.target.closest(".done-button");
        const botonEliminar = event.target.closest(".delete-button");

        if (botonCompletar) {
            const parentTask = botonCompletar.closest("[data-task-id]");
            if (!parentTask) return;

            const taskId = Number(parentTask.dataset.taskId);
            botonCompletar.disabled = true;
            try {
                const actualizada = await taskManager.toggleTaskStatus(taskId);
                taskManager.render(filtroActual, buscador ? buscador.value : "");
                if (actualizada) {
                    const mensaje = actualizada.status === "DONE"
                        ? "¡Misión marcada como completada!"
                        : "Misión devuelta a pendiente.";
                    mostrarToast(mensaje, "success");
                }
            } catch (error) {
                mostrarErrorValidacion("No se pudo actualizar el estado de la misión.");
                mostrarToast("Error al actualizar la misión.", "danger");
                console.error(error);
            } finally {
                botonCompletar.disabled = false;
            }
            return;
        }

        if (botonEliminar) {
            const parentTask = botonEliminar.closest("[data-task-id]");
            if (!parentTask) return;

            const taskId = Number(parentTask.dataset.taskId);
            botonEliminar.disabled = true;
            try {
                await taskManager.deleteTask(taskId);
                taskManager.render(filtroActual, buscador ? buscador.value : "");
                mostrarToast("Misión eliminada correctamente.", "warning");
            } catch (error) {
                mostrarErrorValidacion("No se pudo eliminar la misión.");
                mostrarToast("Error al eliminar la misión.", "danger");
                console.error(error);
            } finally {
                botonEliminar.disabled = false;
            }
        }
    });
}

if (filtrosContainer) {
    filtrosContainer.addEventListener("click", (event) => {
        const boton = event.target.closest("button[data-filtro]");
        if (!boton) return;

        const menuPorFiltro = {
            todas: "misiones",
            pendientes: "",
            completadas: "completadas",
            vencidas: "misiones",
            hoy: "hoy"
        };
        actualizarVista(boton.dataset.filtro, menuPorFiltro[boton.dataset.filtro]);
    });
}

menuLinks.forEach((link) => {
    const filtro = link.dataset.filtro;
    const menuItem = link.dataset.menuItem;
    if (!filtro || !menuItem) return;

    link.addEventListener("click", () => {
        if (menuItem === "inicio" && buscador) {
            buscador.value = "";
        }
        actualizarVista(filtro, menuItem);
    });
});

if (buscador) {
    buscador.addEventListener("input", () => {
        taskManager.render(filtroActual, buscador.value);
    });
}

// ===== Lógica del Minijuego Dino Runner (Canvas 2D) ===== //
const canvas = document.querySelector("#dinoCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;
const btnPlayDino = document.querySelector("#btn-play-dino");
const btnReiniciar = document.querySelector("#btn-reiniciar-dino");

const suelo = 205;
const CACTUS_INICIAL_X = 760;
let dino = { x: 95, y: suelo - 50, ancho: 50, alto: 50, vy: 0, saltando: false };
let cactus = { x: CACTUS_INICIAL_X, y: suelo - 48, ancho: 30, alto: 48 };
let gravedad = 0.72;
let velocidadCactus = 7;
let puntaje = 0;
let juegoIniciado = false;
let juegoTerminado = false;
let animacionId;
let pasos = 0;
let tiempoAnterior = 0;

function dibujarEscenarioBase() {
    if (!canvas || !ctx) return;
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
}

function dibujarDino() {
    if (!ctx) return;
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
    if (!ctx) return;
    ctx.fillStyle = "#4d9b45";
    ctx.fillRect(cactus.x + 10, cactus.y, 10, cactus.alto);
    ctx.fillRect(cactus.x, cactus.y + 15, 10, 8);
    ctx.fillRect(cactus.x, cactus.y + 8, 5, 15);
    ctx.fillRect(cactus.x + 20, cactus.y + 22, 10, 8);
    ctx.fillRect(cactus.x + 25, cactus.y + 15, 5, 15);
    ctx.fillStyle = "#77bd59";
    ctx.fillRect(cactus.x + 10, cactus.y, 5, 8);
}

function dibujarPantallaEspera() {
    if (!canvas || !ctx) return;
    dibujarEscenarioBase();
    dibujarDino();
    dibujarCactus();

    ctx.fillStyle = "rgba(8, 12, 10, 0.42)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffcc00";
    ctx.font = "bold 36px VT323, monospace";
    ctx.fillText("PULSA (JUGAR) PARA COMENZAR", canvas.width / 2, 118);
}

function actualizarJuego(timestamp) {
    if (!canvas || !ctx || !juegoIniciado || juegoTerminado) return;

    const delta = tiempoAnterior === 0
        ? 1
        : Math.min((timestamp - tiempoAnterior) / (1000 / 60), 2);
    tiempoAnterior = timestamp;

    dibujarEscenarioBase();

    dino.y += dino.vy * delta;
    dino.vy += gravedad * delta;

    if (dino.y >= suelo - dino.alto) {
        dino.y = suelo - dino.alto;
        dino.saltando = false;
    }

    cactus.x -= velocidadCactus * delta;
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
        juegoIniciado = false;
        ctx.fillStyle = "rgba(8, 12, 10, 0.72)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffcc00";
        ctx.font = "bold 42px VT323, monospace";
        ctx.fillText("¡FIN DE LA PARTIDA!", canvas.width / 2, 115);
        ctx.fillStyle = "#ffffff";
        ctx.font = "22px Poppins, sans-serif";
        ctx.fillText("PULSA (JUGAR) PARA VOLVER A INTENTARLO", canvas.width / 2, 155);
        return;
    }

    dibujarDino();
    dibujarCactus();

    ctx.fillStyle = "#fff";
    ctx.textAlign = "right";
    ctx.font = "22px VT323, monospace";
    ctx.fillText("PUNTOS: " + String(puntaje).padStart(4, "0"), canvas.width - 22, 30);
    pasos += delta;

    if (juegoIniciado && !juegoTerminado) {
        animacionId = requestAnimationFrame(actualizarJuego);
    }
}

function iniciarJuego() {
    if (!canvas) return;
    if (juegoIniciado && !juegoTerminado) {
        canvas.focus({ preventScroll: true });
        return;
    }

    cancelAnimationFrame(animacionId);
    if (juegoTerminado) {
        dino.y = suelo - dino.alto;
        dino.vy = 0;
        dino.saltando = false;
        cactus.x = CACTUS_INICIAL_X;
        puntaje = 0;
        velocidadCactus = 7;
        pasos = 0;
        juegoTerminado = false;
    }
    tiempoAnterior = 0;
    juegoIniciado = true;
    canvas.focus({ preventScroll: true });
    animacionId = requestAnimationFrame(actualizarJuego);
}

function saltar() {
    if (!juegoIniciado || juegoTerminado) return;
    if (!dino.saltando) {
        dino.vy = -10;
        dino.saltando = true;
    }
}

function reiniciarJuego() {
    if (!canvas) return;
    cancelAnimationFrame(animacionId);
    tiempoAnterior = 0;
    dino.y = suelo - dino.alto;
    dino.vy = 0;
    dino.saltando = false;
    cactus.x = CACTUS_INICIAL_X;
    puntaje = 0;
    velocidadCactus = 7;
    pasos = 0;
    juegoIniciado = false;
    juegoTerminado = false;
    dibujarPantallaEspera();
}

if (canvas) {
    canvas.addEventListener("keydown", (e) => {
        if (e.code !== "Space") return;
        e.preventDefault();
        saltar();
    });

    canvas.addEventListener("click", () => {
        canvas.focus();
        if (juegoIniciado && !juegoTerminado) {
            saltar();
        }
    });
}

if (btnPlayDino) {
    btnPlayDino.addEventListener("click", iniciarJuego);
}
if (btnReiniciar) {
    btnReiniciar.addEventListener("click", reiniciarJuego);
}

// Arranque inicial cargando desde la API
(async () => {
    actualizarBotonSfx();
    actualizarBotonesPreset();
    actualizarBotonPlayAmbient();
    inicializarSpotify();
    await taskManager.load();
    taskManager.render(filtroActual, "");
    dibujarPantallaEspera();
})();