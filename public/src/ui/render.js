/**
 * Modul UI & Manipulasi DOM
 * Seluruh rendering data pengguna menggunakan createElement & textContent
 * (tanpa raw innerHTML) untuk mencegah DOM-based XSS.
 */

import { formatRelativeTime, formatTelemetrySummary } from "../utils/helpers.js";

const STATUS_CLASS_MAP = {
  Optimal: "status-optimal",
  "Needs Mist": "status-mist",
  Critical: "status-critical",
};

const createTextElement = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;
  return el;
};

export const renderMetrics = ({ total, optimalCount, avgHumidity, alertCount }) => {
  document.querySelector("#kpi-total").textContent = String(total);
  document.querySelector("#kpi-optimal").textContent = String(optimalCount);
  document.querySelector("#kpi-humidity").textContent = `${avgHumidity}%`;
  document.querySelector("#kpi-alerts").textContent = String(alertCount);
};

// Isi <select> bioma pada form dan filter dari data API (opsi pertama = placeholder).
export const renderBiomeOptions = (biomes) => {
  ["#specimen-biome", "#filter-biome"].forEach((selector) => {
    const select = document.querySelector(selector);
    const previousValue = select.value;
    const placeholder = select.firstElementChild;

    const options = biomes.map(({ id, name }) => {
      const option = document.createElement("option");
      option.value = String(id);
      option.textContent = name;
      return option;
    });

    select.replaceChildren(placeholder, ...options);
    select.value = biomes.some(({ id }) => String(id) === previousValue)
      ? previousValue
      : placeholder.value;
  });
};

export const renderSpecimenTable = (specimens) => {
  const tbody = document.querySelector("#specimen-tbody");
  const emptyState = document.querySelector("#empty-state");
  const countBadge = document.querySelector("#result-count");

  countBadge.textContent = `${specimens.length} item`;

  if (specimens.length === 0) {
    tbody.replaceChildren();
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  const fragment = document.createDocumentFragment();

  specimens.forEach((specimen) => {
    const { id, name, biome, humidity, temperature, curatorEmail, status, notes, updatedAt } =
      specimen;
    const updatedLabel = formatRelativeTime(updatedAt);

    const row = document.createElement("tr");
    row.dataset.id = id;

    // Kolom 1: Spesimen + Catatan
    const nameCell = document.createElement("td");
    nameCell.appendChild(createTextElement("div", "specimen-title", name));
    const subText = notes ? `${notes} · ${updatedLabel}` : updatedLabel;
    nameCell.appendChild(createTextElement("div", "specimen-notes", subText));

    // Kolom 2: Bioma
    const biomeCell = document.createElement("td");
    biomeCell.appendChild(createTextElement("span", "mono-pill", biome.name));

    // Kolom 3: Telemetri
    const telemetryCell = document.createElement("td");
    const telemetryWrap = document.createElement("div");
    telemetryWrap.className = "telemetry-pills";
    telemetryWrap.appendChild(
      createTextElement("span", "mono-pill", formatTelemetrySummary({ humidity, temperature }))
    );
    telemetryCell.appendChild(telemetryWrap);

    // Kolom 4: Email Kurator
    const emailCell = createTextElement("td", "", curatorEmail);

    // Kolom 5: Status
    const statusCell = document.createElement("td");
    const statusClass = STATUS_CLASS_MAP[status] || "status-optimal";
    statusCell.appendChild(createTextElement("span", `status-pill ${statusClass}`, status));

    // Kolom 6: Aksi (Edit & Hapus)
    const actionCell = document.createElement("td");
    actionCell.className = "col-actions";
    const actionWrap = document.createElement("div");
    actionWrap.className = "row-actions";

    const editBtn = createTextElement("button", "btn btn-secondary btn-sm", "Edit");
    editBtn.type = "button";
    editBtn.dataset.action = "edit";
    editBtn.dataset.id = id;

    const deleteBtn = createTextElement("button", "btn btn-danger-ghost btn-sm", "Hapus");
    deleteBtn.type = "button";
    deleteBtn.dataset.action = "delete";
    deleteBtn.dataset.id = id;

    actionWrap.append(editBtn, deleteBtn);
    actionCell.appendChild(actionWrap);

    row.append(nameCell, biomeCell, telemetryCell, emailCell, statusCell, actionCell);
    fragment.appendChild(row);
  });

  tbody.replaceChildren(fragment);
};

export const renderFormErrors = (errors = {}) => {
  const fieldMap = {
    name: "#specimen-name",
    biomeId: "#specimen-biome",
    humidity: "#specimen-humidity",
    temperature: "#specimen-temp",
    curatorEmail: "#specimen-email",
    status: "#specimen-status",
    notes: "#specimen-notes",
  };

  Object.entries(fieldMap).forEach(([key, selector]) => {
    const inputEl = document.querySelector(selector);
    const errorEl = document.querySelector(`#error-${key}`);
    const message = errors[key] || "";

    if (errorEl) errorEl.textContent = message;
    if (inputEl) {
      inputEl.classList.toggle("input-error", Boolean(message));
    }
  });
};

export const populateFormForEdit = (specimen) => {
  const { id, name, biomeId, humidity, temperature, curatorEmail, status, notes } = specimen;

  document.querySelector("#specimen-id").value = id;
  document.querySelector("#specimen-name").value = name;
  document.querySelector("#specimen-biome").value = String(biomeId);
  document.querySelector("#specimen-humidity").value = humidity;
  document.querySelector("#specimen-temp").value = temperature;
  document.querySelector("#specimen-email").value = curatorEmail;
  document.querySelector("#specimen-status").value = status;
  document.querySelector("#specimen-notes").value = notes || "";

  const modeBadge = document.querySelector("#form-mode-badge");
  modeBadge.textContent = "Mode: Edit";
  modeBadge.classList.add("editing");

  document.querySelector("#submit-btn").textContent = "Perbarui Spesimen";
  document.querySelector("#cancel-edit-btn").classList.remove("hidden");
  renderFormErrors({});
};

export const resetSpecimenForm = () => {
  const form = document.querySelector("#specimen-form");
  form.reset();
  document.querySelector("#specimen-id").value = "";

  const modeBadge = document.querySelector("#form-mode-badge");
  modeBadge.textContent = "Mode: Tambah";
  modeBadge.classList.remove("editing");

  document.querySelector("#submit-btn").textContent = "Simpan Spesimen";
  document.querySelector("#cancel-edit-btn").classList.add("hidden");
  renderFormErrors({});
};

export const setLoadingState = (isLoading, message = "Memproses permintaan...") => {
  const banner = document.querySelector("#loading-overlay");
  const textEl = document.querySelector("#loading-text");
  const submitBtn = document.querySelector("#submit-btn");
  const syncBtn = document.querySelector("#sync-btn");

  textEl.textContent = message;
  banner.classList.toggle("hidden", !isLoading);
  submitBtn.disabled = isLoading;
  syncBtn.disabled = isLoading;
};

// Banner error persisten (mis. gagal memuat data dari server); tombol "Coba Lagi" dipasang di app.js.
export const showErrorBanner = (message) => {
  document.querySelector("#error-banner-text").textContent = message;
  document.querySelector("#error-banner").classList.remove("hidden");
};

export const hideErrorBanner = () => {
  document.querySelector("#error-banner").classList.add("hidden");
};

export const showToast = (message, type = "info") => {
  const container = document.querySelector("#toast-container");
  while (container.children.length >= 2) {
    container.firstElementChild.remove();
  }
  const toast = createTextElement("div", `toast ${type}`, message);
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
};
