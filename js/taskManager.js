// ===== Clase TaskManager con Backend REST · Jhoinercraft ===== //

const API_URL = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:8080/api/tasks"
    : "https://jhoinercraft-backend.onrender.com/api/tasks";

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
    }

    async load() {
        try {
            const response = await fetch(API_URL);
            if (!response.ok) {
                throw new Error(`Error al cargar tareas: HTTP ${response.status}`);
            }
            const data = await response.json();
            this.tasks = Array.isArray(data) ? data : [];
            const maxId = this.tasks.reduce((max, t) => (Number.isInteger(t?.id) ? Math.max(max, t.id) : max), 0);
            this.currentId = maxId;
        } catch (error) {
            console.error("No se pudieron cargar las tareas desde el backend:", error);
            this.tasks = [];
        }
    }

    async addTask(name, description, dueDate, priority = "Media", status = "PORHACER") {
        const payload = {
            name,
            description,
            dueDate,
            priority,
            status
        };

        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`Error al crear tarea: HTTP ${response.status}`);
        }

        const created = await response.json();
        this.tasks.push(created);
        return created;
    }

    getTaskById(taskId) {
        const numericId = Number(taskId);
        return this.tasks.find((task) => Number(task.id) === numericId);
    }

    async toggleTaskStatus(taskId) {
        const numericId = Number(taskId);
        const task = this.getTaskById(numericId);
        if (!task) return null;

        const nextStatus = task.status === "DONE" ? "PORHACER" : "DONE";
        const updatedPayload = {
            name: task.name,
            description: task.description,
            dueDate: task.dueDate,
            priority: task.priority || "Media",
            status: nextStatus
        };

        const response = await fetch(`${API_URL}/${numericId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(updatedPayload)
        });

        if (!response.ok) {
            throw new Error(`Error al actualizar tarea: HTTP ${response.status}`);
        }

        const updated = await response.json();
        const index = this.tasks.findIndex((t) => Number(t.id) === numericId);
        if (index !== -1) {
            this.tasks[index] = updated;
        }
        return updated;
    }

    async deleteTask(taskId) {
        const numericId = Number(taskId);
        const response = await fetch(`${API_URL}/${numericId}`, {
            method: "DELETE"
        });

        if (!response.ok && response.status !== 404) {
            throw new Error(`Error al eliminar tarea: HTTP ${response.status}`);
        }

        this.tasks = this.tasks.filter((task) => Number(task.id) !== numericId);
    }

    createTaskHtml(id, name, description, dueDate, priority, status, isOverdue) {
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
                        ${isOverdue ? '<span class="badge bg-danger text-white small">Vencida</span>' : ""}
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

        const isTaskOverdue = (task) => task.status !== "DONE"
            && typeof task.dueDate === "string"
            && /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)
            && task.dueDate < fechaHoy;

        const tareasFiltradas = this.tasks.filter((task) => {
            const isDone = task.status === "DONE";
            if (filtro === "pendientes" && isDone) return false;
            if (filtro === "completadas" && !isDone) return false;
            if (filtro === "hoy" && task.dueDate !== fechaHoy) return false;
            if (filtro === "vencidas" && !isTaskOverdue(task)) return false;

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
                task.status,
                isTaskOverdue(task)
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
```[cite: 13]

### Para guardarlo desde la terminal en `Planificador_de_tareas`

```bash
cat << 'EOF' > js/taskManager.js
// ===== Clase TaskManager con Backend REST · Jhoinercraft ===== //

const API_URL = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:8080/api/tasks"
    : "https://jhoinercraft-backend.onrender.com/api/tasks";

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
    }

    async load() {
        try {
            const response = await fetch(API_URL);
            if (!response.ok) {
                throw new Error(`Error al cargar tareas: HTTP ${response.status}`);
            }
            const data = await response.json();
            this.tasks = Array.isArray(data) ? data : [];
            const maxId = this.tasks.reduce((max, t) => (Number.isInteger(t?.id) ? Math.max(max, t.id) : max), 0);
            this.currentId = maxId;
        } catch (error) {
            console.error("No se pudieron cargar las tareas desde el backend:", error);
            this.tasks = [];
        }
    }

    async addTask(name, description, dueDate, priority = "Media", status = "PORHACER") {
        const payload = {
            name,
            description,
            dueDate,
            priority,
            status
        };

        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`Error al crear tarea: HTTP ${response.status}`);
        }

        const created = await response.json();
        this.tasks.push(created);
        return created;
    }

    getTaskById(taskId) {
        const numericId = Number(taskId);
        return this.tasks.find((task) => Number(task.id) === numericId);
    }

    async toggleTaskStatus(taskId) {
        const numericId = Number(taskId);
        const task = this.getTaskById(numericId);
        if (!task) return null;

        const nextStatus = task.status === "DONE" ? "PORHACER" : "DONE";
        const updatedPayload = {
            name: task.name,
            description: task.description,
            dueDate: task.dueDate,
            priority: task.priority || "Media",
            status: nextStatus
        };

        const response = await fetch(`${API_URL}/${numericId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(updatedPayload)
        });

        if (!response.ok) {
            throw new Error(`Error al actualizar tarea: HTTP ${response.status}`);
        }

        const updated = await response.json();
        const index = this.tasks.findIndex((t) => Number(t.id) === numericId);
        if (index !== -1) {
            this.tasks[index] = updated;
        }
        return updated;
    }

    async deleteTask(taskId) {
        const numericId = Number(taskId);
        const response = await fetch(`${API_URL}/${numericId}`, {
            method: "DELETE"
        });

        if (!response.ok && response.status !== 404) {
            throw new Error(`Error al eliminar tarea: HTTP ${response.status}`);
        }

        this.tasks = this.tasks.filter((task) => Number(task.id) !== numericId);
    }

    createTaskHtml(id, name, description, dueDate, priority, status, isOverdue) {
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
                        ${isOverdue ? '<span class="badge bg-danger text-white small">Vencida</span>' : ""}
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

        const isTaskOverdue = (task) => task.status !== "DONE"
            && typeof task.dueDate === "string"
            && /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)
            && task.dueDate < fechaHoy;

        const tareasFiltradas = this.tasks.filter((task) => {
            const isDone = task.status === "DONE";
            if (filtro === "pendientes" && isDone) return false;
            if (filtro === "completadas" && !isDone) return false;
            if (filtro === "hoy" && task.dueDate !== fechaHoy) return false;
            if (filtro === "vencidas" && !isTaskOverdue(task)) return false;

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
                task.status,
                isTaskOverdue(task)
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
EOF
git add js/taskManager.js
git commit -m "Normalizar IDs numericos en TaskManager"
git push