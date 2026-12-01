import { apiRequest, TOKEN_KEY, USER_KEY } from "./src/api.js";

function showMessage(element, message, isSuccess = false) {
  if (!element) return;
  element.textContent = message;
  element.hidden = false;
  element.classList.toggle("message-success", isSuccess);
}

function setButtonBusy(button, busy, busyText) {
  if (!button.dataset.defaultText) button.dataset.defaultText = button.textContent.trim();
  button.disabled = busy;
  button.textContent = busy ? busyText : button.dataset.defaultText;
}

async function handleLogin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const message = document.getElementById("form-message");
  message.hidden = true;
  setButtonBusy(button, true, "Validando acceso...");

  try {
    const formData = new FormData(form);
    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password")
      })
    });

    if (!result?.token) throw new Error("La API no devolvio un token de acceso.");
    localStorage.setItem(TOKEN_KEY, result.token);
    if (result.user) localStorage.setItem(USER_KEY, JSON.stringify(result.user));
    window.location.assign("home.html");
  } catch (error) {
    showMessage(message, error.message || "No fue posible iniciar sesion.");
    setButtonBusy(button, false);
  }
}

async function handleRegister(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const message = document.getElementById("form-message");
  message.hidden = true;
  setButtonBusy(button, true, "Creando cuenta...");

  try {
    const formData = new FormData(form);
    await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: formData.get("name"),
        email: formData.get("email"),
        itsonId: formData.get("itsonId"),
        password: formData.get("password")
      })
    });
    form.reset();
    showMessage(message, "Cuenta creada. Ya puedes iniciar sesion.", true);
  } catch (error) {
    showMessage(message, error.message || "No fue posible crear la cuenta.");
  } finally {
    setButtonBusy(button, false);
  }
}

function readStoredUser() {
  const storedUser = localStorage.getItem(USER_KEY);
  if (!storedUser) return null;
  try {
    return JSON.parse(storedUser);
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

function setHomeMessage(message, isSuccess = false) {
  showMessage(document.getElementById("home-message"), message, isSuccess);
}

function updateProjectForm(project = null) {
  const form = document.getElementById("project-form");
  const editId = document.getElementById("project-id");
  const button = document.getElementById("save-project");
  const cancelButton = document.getElementById("cancel-edit");
  editId.value = project?._id || project?.id || "";
  form.elements.title.value = project?.title || "";
  form.elements.description.value = project?.description || "";
  form.elements.repository.value = project?.repository || "";
  form.elements.technologies.value = Array.isArray(project?.technologies)
    ? project.technologies.join(", ")
    : "";
  button.innerHTML = project
    ? '<span aria-hidden="true">✧</span> Actualizar registro'
    : '<span aria-hidden="true">✧</span> Guardar en el archivo';
  cancelButton.hidden = !project;
  document.getElementById("form-heading").textContent = project
    ? "Editar proyecto"
    : "Registrar un proyecto";
}

async function editProject(projectId) {
  if (!projectId) {
    setHomeMessage("Este proyecto no tiene un identificador valido.");
    return;
  }

  try {
    const project = await apiRequest(`/projects/${encodeURIComponent(projectId)}`, {}, true);
    if (!project || typeof project !== "object") {
      throw new Error("No se pudo cargar el proyecto para editarlo.");
    }
    updateProjectForm(project);
    document.getElementById("new-project").scrollIntoView({ behavior: "smooth" });
    document.getElementById("project-title").focus();
  } catch (error) {
    setHomeMessage(error.message || "No fue posible consultar el proyecto.");
  }
}

async function saveProject(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = document.getElementById("save-project");
  const projectId = form.elements.projectId.value;
  const technologies = form.elements.technologies.value
    .split(",")
    .map((technology) => technology.trim())
    .filter(Boolean);
  const project = {
    title: form.elements.title.value.trim(),
    description: form.elements.description.value.trim(),
    technologies,
    images: [],
    repository: form.elements.repository.value.trim()
  };

  if (!projectId && !project.repository) delete project.repository;
  if (!projectId) {
    const user = readStoredUser();
    const userId = user?.id || user?._id;
    if (!userId) {
      setHomeMessage("No se encontro el identificador de tu cuenta. Vuelve a iniciar sesion.");
      return;
    }
    project.userId = userId;
  }

  button.disabled = true;
  try {
    await apiRequest(projectId ? `/projects/${encodeURIComponent(projectId)}` : "/projects", {
      method: projectId ? "PUT" : "POST",
      body: JSON.stringify(project)
    }, true);
    form.reset();
    updateProjectForm();
    await window.refreshProjects();
    setHomeMessage(projectId ? "Proyecto actualizado." : "Proyecto agregado al archivo.", true);
  } catch (error) {
    setHomeMessage(error.message || "No fue posible guardar el proyecto.");
  } finally {
    button.disabled = false;
  }
}

async function removeProject(projectId, title) {
  if (!projectId) {
    setHomeMessage("Este proyecto no tiene un identificador valido.");
    return;
  }
  if (!window.confirm(`Eliminar "${title}" del archivo?`)) return;

  try {
    await apiRequest(`/projects/${encodeURIComponent(projectId)}`, { method: "DELETE" }, true);
    setHomeMessage("Proyecto eliminado del archivo.", true);
    await window.refreshProjects();
  } catch (error) {
    setHomeMessage(error.message || "No fue posible eliminar el proyecto.");
  }
}

function initializeHome() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    window.location.replace("login.html");
    return;
  }

  const user = readStoredUser();
  if (user?.name) document.getElementById("user-name").textContent = user.name;

  document.getElementById("project-form").addEventListener("submit", saveProject);
  document.getElementById("cancel-edit").addEventListener("click", () => {
    document.getElementById("project-form").reset();
    updateProjectForm();
  });
  document.getElementById("logout-button").addEventListener("click", () => {
    endSession();
  });
  window.setHomeMessage = setHomeMessage;
  window.editProject = editProject;
  window.removeProject = removeProject;
}

async function endSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.location.replace("login.html");
}

const page = document.body.dataset.page;
if (page === "login") document.getElementById("login-form").addEventListener("submit", handleLogin);
if (page === "register") document.getElementById("register-form").addEventListener("submit", handleRegister);
if (page === "home") initializeHome();
if (!page) window.location.replace("login.html");
