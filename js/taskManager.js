// ===== Clase TaskManager · Jhoinercraft ===== //

function escapeHtml(value) {
    const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#39;"
    };

    return String(value ?? "").replace(/[&<>"']/g, (character) => entities[character]);
}

class TaskManager {
    constructor(currentId = 0) {
        this.tasks = [];
        this.currentId = currentId;
        this.storageKey = "jhoinercraft_misiones_v1";
    }

    addTask(name, description, dueDate, priority = "Media", status = "PORHACER") {
        this.currentId++;

        const nuevaTarea = {
            id: this.currentId,
            name: name,
            description: description,
            dueDate: dueDate || "Sin fecha",
            priority: priority,
            status: status
        };

        this.tasks.push(nuevaTarea);
        return nuevaTarea;
    }

    getTaskById(taskId) {
        let foundTask;
        for (const task of this.tasks) {
            if (task.id === taskId) {
                foundTask = task;
                break;
            }
        }
        return foundTask;
    }

    toggleTaskStatus(taskId) {
        const task = this.getTaskById(taskId);
        if (task) {
            task.status = task.status === "DONE" ? "PORHACER" : "DONE";
        }
        return task;
    }

    deleteTask(taskId) {
        const newTasks = [];
        for (const task of this.tasks) {
            if (task.id !== taskId) {
                newTasks.push(task);
            }
        }
        this.tasks = newTasks;
    }

    save() {
        const payload = {
            tasks: this.tasks,
            currentId: this.currentId
        };
        localStorage.setItem(this.storageKey, JSON.stringify(payload));
    }

    load() {
        const raw = localStorage.getItem(this.storageKey);
        if (!raw) return;

        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed.tasks)) {
                this.tasks = parsed.tasks;
                const ultimoId = this.tasks.reduce((maxId, task) => {
                    return Number.isInteger(task?.id) ? Math.max(maxId, task.id) : maxId;
                }, 0);
                const currentId = Number.isInteger(parsed.currentId) ? parsed.currentId : 0;
                this.currentId = Math.max(currentId, ultimoId);
            }
        } catch (error) {
            console.error("Error al cargar misiones desde localStorage:", error);
        }
    }

    createTaskHtml(id, name, description, dueDate, priority, status) {
        const isDone = status === "DONE";
        const prioridades = {
            baja: "prioridad-baja",
            media: "prioridad-media",
            alta: "prioridad-alta"
        };
        const prioridadClase = prioridades[String(priority || "Media").toLowerCase()] || "prioridad-media";
        const estadoTexto = isDone ? "Completada" : "Por hacer";
        const estadoBadgeClase = isDone ? "bg-success text-white" : "bg-dark border text-warning";

        return `
            <li class="tarea-card ${prioridadClase} ${isDone ? "tarea-completada" : ""} d-flex justify-content-between align-items-start gap-3" data-task-id="${escapeHtml(id)}">
                <div class="flex-grow-1">
                    <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <h5 class="h6 fw-bold mb-0 text-white ${isDone ? "titulo-completado" : ""}">${escapeHtml(name)}</h5>
                        <span class="badge ${estadoBadgeClase} small">${estadoTexto}</span>
                    </div>
                    <p class="small text-white-50 mb-2">${escapeHtml(description)}</p>
                    <div class="d-flex flex-wrap gap-2">
                        <span class="badge bg-dark border text-warning small"><i class="bi bi-calendar3 me-1"></i>${escapeHtml(dueDate)}</span>
                        <span class="badge bg-secondary small">${escapeHtml(priority)}</span>
                    </div>
                </div>
                <div class="d-flex gap-1 flex-shrink-0">
                    <button class="done-button btn ${isDone ? "btn-success" : "btn-outline-success"} btn-sm" type="button" title="Marcar / desmarcar completada">
                        <i class="bi bi-check-lg"></i>
                    </button>
                    <button class="delete-button btn btn-outline-danger btn-sm" type="button" title="Eliminar misión">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </li>
        `;
    }

    render(filtro = "todas", busqueda = "") {
        const listaTareas = document.querySelector("#lista-tareas");
        const contadorTareas = document.querySelector("#contador-tareas");

        if (!listaTareas) return;

        const termino = busqueda.trim().toLowerCase();
        const fechaActual = new Date();
        const fechaHoy = [
            fechaActual.getFullYear(),
            String(fechaActual.getMonth() + 1).padStart(2, "0"),
            String(fechaActual.getDate()).padStart(2, "0")
        ].join("-");

        const tareasFiltradas = this.tasks.filter((task) => {
            const isDone = task.status === "DONE";
            if (filtro === "pendientes" && isDone) return false;
            if (filtro === "completadas" && !isDone) return false;
            if (filtro === "hoy" && task.dueDate !== fechaHoy) return false;

            if (termino) {
                const coincideTitulo = String(task.name).toLowerCase().includes(termino);
                const coincideDesc = String(task.description).toLowerCase().includes(termino);
                return coincideTitulo || coincideDesc;
            }
            return true;
        });

        let html = "";
        for (const task of tareasFiltradas) {
            html += this.createTaskHtml(
                task.id,
                task.name,
                task.description,
                task.dueDate,
                task.priority,
                task.status
            );
        }

        if (tareasFiltradas.length === 0) {
            html = `<li class="text-center text-white-50 py-4 small">No hay misiones registradas en esta vista. ¡Empieza a crear una aventura!</li>`;
        }

        listaTareas.innerHTML = html;

        if (contadorTareas) {
            contadorTareas.textContent = tareasFiltradas.length;
        }
    }
}