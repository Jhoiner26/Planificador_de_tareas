// ===== Lógica Principal + Lluvia Relajante + Spotify + Dino · Jhoinercraft ===== //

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

// Elementos del panel lateral: Lluvia suave + Spotify
const btnToggleAmbient = document.querySelector("#btn-toggle-ambient");
const btnToggleSfx = document.querySelector("#btn-toggle-sfx");
const rangoVolumenAmbient = document.querySelector("#rango-volumen-ambient");
const valorVolumenAmbient = document.querySelector("#valor-volumen-ambient");

const formSpotify = document.querySelector("#form-spotify");
const inputSpotifyUrl = document.querySelector("#input-spotify-url");
const spotifyIframe = document.querySelector("#spotify-iframe");
const btnSpotifyReset = document.querySelector("#btn-spotify-reset");
const botonesPresetSpotify = document.querySelectorAll(".btn-preset-spotify");

const SPOTIFY_STORAGE_KEY = "jhoinercraft_spotify_embed_url";
const SFX_STORAGE_KEY = "jhoinercraft_sfx_enabled";
const SPOTIFY_DEFAULT_EMBED = "https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO?utm_source=generator&theme=0";

let filtroActual = "todas";
let menuActual = "inicio";

// ===== Motor de Audio: Lluvia natural suave (ruido marrón filtrado) + Clic sutil ===== //
let audioCtx = null;
let rainSource = null;
let rainGain = null;
let lluviaActiva = false;
let sfxActivos = localStorage.getItem(SFX_STORAGE_KEY) !== "false";

function asegurarAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!audioCtx) {
        audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }
    return audioCtx;
}

function reproducirClickSutil() {
    if (!sfxActivos) return;
    const ctxAudio = asegurarAudioContext();
    if (!ctxAudio) return;

    const ahora = ctxAudio.currentTime;
    const osc = ctxAudio.createOscillator();
    const clickGain = ctxAudio.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(780, ahora);
    osc.frequency.exponentialRampToValueAtTime(340, ahora + 0.025);

    clickGain.gain.setValueAtTime(0.08, ahora);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, ahora + 0.028);

    osc.connect(clickGain);
    clickGain.connect(ctxAudio.destination);

    osc.start(ahora);
    osc.stop(ahora + 0.03);
}

function actualizarBotonSfx() {
    if (!btnToggleSfx) return;
    btnToggleSfx.innerHTML = sfxActivos
        ? '<i class="bi bi-volume-up-fill me-1"></i>Clics UI'
        : '<i class="bi bi-volume-mute-fill me-1"></i>Silencio';
    btnToggleSfx.classList.toggle("btn-outline-warning", sfxActivos);
    btnToggleSfx.classList.toggle("btn-outline-secondary", !sfxActivos);
}

function obtenerVolumenLluvia() {
    const val = rangoVolumenAmbient ? Number(rangoVolumenAmbient.value) : 50;
    return Math.max(0, Math.min(1, val / 100)) * 0.25;
}

function actualizarBotonLluvia() {
    if (!btnToggleAmbient) return;
    btnToggleAmbient.innerHTML = lluviaActiva
        ? '<i class="bi bi-pause-fill me-1"></i> Pausar lluvia'
        : '<i class="bi bi-play-fill me-1"></i> Activar lluvia suave';
}

function iniciarLluviaSuave() {
    const ctxAudio = asegurarAudioContext();
    if (!ctxAudio) return;

    detenerLluviaSuave(false);

    // Generar buffer de 4 segundos de ruido marrón (sonido cálido tipo lluvia constante)
    const bufferSize = ctxAudio.sampleRate * 4;
    const buffer = ctxAudio.createBuffer(1, bufferSize, ctxAudio.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = data[i];
        data[i] *= 2.8;
    }

    rainSource = ctxAudio.createBufferSource();
    rainSource.buffer = buffer;
    rainSource.loop = true;

    const filtroLluvia = ctxAudio.createBiquadFilter();
    filtroLluvia.type = "lowpass";
    filtroLluvia.frequency.setValueAtTime(650, ctxAudio.currentTime);

    rainGain = ctxAudio.createGain();
    rainGain.gain.setValueAtTime(0.0001, ctxAudio.currentTime);
    rainGain.gain.linearRampToValueAtTime(obtenerVolumenLluvia(), ctxAudio.currentTime + 0.8);

    rainSource.connect(filtroLluvia);
    filtroLluvia.connect(rainGain);
    rainGain.connect(ctxAudio.destination);

    rainSource.start();
    lluviaActiva = true;
    actualizarBotonLluvia();
}

function detenerLluviaSuave(actualizarUI = true) {
    if (rainSource) {
        try {
            rainSource.stop();
            rainSource.disconnect();
        } catch {
            // Ignorar si ya estaba detenido
        }
        rainSource = null;
    }
    lluviaActiva = false;
    if (actualizarUI) {
        actualizarBotonLluvia();
    }
}

document.addEventListener("click", (event) => {
    const disparador = event.target.closest("button, .nav-link, .navbar-brand");
    if (!disparador || disparador.id === "btn-toggle-sfx") return;
    reproducirClickSutil();
});

if (btnToggleSfx) {
    btnToggleSfx.addEventListener("click", () => {
        sfxActivos = !sfxActivos;
        localStorage.setItem(SFX_STORAGE_KEY, String(sfxActivos));
        actualizarBotonSfx();
        if (sfxActivos) {
            reproducirClickSutil();
        }
    });
}

if (btnToggleAmbient) {
    btnToggleAmbient.addEventListener("click", () => {
        if (lluviaActiva) {
            detenerLluviaSuave();
        } else {
            iniciarLluviaSuave();
        }
    });
}

if (rangoVolumenAmbient) {
    rangoVolumenAmbient.addEventListener("input", () => {
        if (valorVolumenAmbient) {
            valorVolumenAmbient.textContent = `${rangoVolumenAmbient.value}%`;
        }
        if (rainGain && audioCtx) {
            rainGain.gain.setTargetAtTime(obtenerVolumenLluvia(), audioCtx.currentTime, 0.08);
        }
    });
}

// ===== Spotify Embed & Presets de Relajación ===== //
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

function marcarPresetActivo(embedUrl) {
    botonesPresetSpotify.forEach((btn) => {
        const presetEmbed = convertirAEmbedSpotify(btn.dataset.spotifyUrl);
        btn.classList.toggle("active", presetEmbed === embedUrl);
    });
}

function cargarEnSpotify(urlTexto, mensajeExito) {
    if (!spotifyIframe) return false;
    const embedUrl = convertirAEmbedSpotify(urlTexto);
    if (!embedUrl) return false;

    spotifyIframe.src = embedUrl;
    localStorage.setItem(SPOTIFY_STORAGE_KEY, embedUrl);
    marcarPresetActivo(embedUrl);
    if (mensajeExito) {
        mostrarToast(mensajeExito, "success");
    }
    return true;
}

function inicializarSpotify() {
    if (!spotifyIframe) return;
    const guardado = localStorage.getItem(SPOTIFY_STORAGE_KEY);
    const urlInicial = guardado || SPOTIFY_DEFAULT_EMBED;
    spotifyIframe.src = urlInicial;
    marcarPresetActivo(urlInicial);
}

botonesPresetSpotify.forEach((btn) => {
    btn.addEventListener("click", () => {
        cargarEnSpotify(btn.dataset.spotifyUrl, `Cargada playlist: ${btn.textContent.trim()}`);
    });
});

if (formSpotify) {
    formSpotify.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!inputSpotifyUrl) return;

        const ok = cargarEnSpotify(inputSpotifyUrl.value, "Playlist de Spotify cargada.");
        if (!ok) {
            mostrarToast("Pega un enlace válido de Spotify (playlist, álbum o canción).", "danger");
            return;
        }
        inputSpotifyUrl.value = "";
    });
}

if (btnSpotifyReset) {
    btnSpotifyReset.addEventListener("click", () => {
        if (!spotifyIframe) return;
        spotifyIframe.src = SPOTIFY_DEFAULT_EMBED;
        localStorage.removeItem(SPOTIFY_STORAGE_KEY);
        marcarPresetActivo(SPOTIFY_DEFAULT_EMBED);
        mostrarToast("Restaurada playlist Piano Paz.", "warning");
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
    actualizarBotonLluvia();
    inicializarSpotify();
    await taskManager.load();
    taskManager.render(filtroActual, "");
    dibujarPantallaEspera();
})();