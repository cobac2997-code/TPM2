/**
 * Entry Point Aplikasi TerraPulse Lab (Week 2: terhubung ke REST API).
 * Menghubungkan klien API, state sisi klien, dan DOM renderer.
 */

import {
  createSpecimen,
  deleteSpecimen,
  fetchBiomes,
  fetchSpecimens,
  updateSpecimen,
  ApiRequestError,
} from "./api/client.js";
import {
  addSpecimen,
  computeTelemetryMetrics,
  getEditingId,
  getFilteredSpecimens,
  getSpecimenById,
  removeSpecimen,
  replaceSpecimen,
  setBiomes,
  setEditingId,
  setFilter,
  setSpecimens,
} from "./data/state.js";
import {
  hideErrorBanner,
  populateFormForEdit,
  renderBiomeOptions,
  renderFormErrors,
  renderMetrics,
  renderSpecimenTable,
  resetSpecimenForm,
  setLoadingState,
  showErrorBanner,
  showToast,
} from "./ui/render.js";
import { validateSpecimenInput } from "./utils/helpers.js";

const refreshDashboard = () => {
  renderMetrics(computeTelemetryMetrics());
  renderSpecimenTable(getFilteredSpecimens());
};

const readFormPayload = () => ({
  name: document.querySelector("#specimen-name").value.trim(),
  biomeId: document.querySelector("#specimen-biome").value,
  humidity: document.querySelector("#specimen-humidity").value,
  temperature: document.querySelector("#specimen-temp").value,
  curatorEmail: document.querySelector("#specimen-email").value.trim(),
  status: document.querySelector("#specimen-status").value,
  notes: document.querySelector("#specimen-notes").value.trim(),
});

// Muat bioma + spesimen dari server. Dipakai saat start, tombol Sync, dan Coba Lagi.
const loadAllData = async (message) => {
  try {
    setLoadingState(true, message);
    const [biomes, specimens] = await Promise.all([fetchBiomes(), fetchSpecimens()]);
    setBiomes(biomes);
    setSpecimens(specimens);
    renderBiomeOptions(biomes);
    hideErrorBanner();
    refreshDashboard();
    return true;
  } catch (error) {
    showErrorBanner(error.message);
    return false;
  } finally {
    setLoadingState(false);
  }
};

const handleFormSubmit = async (event) => {
  event.preventDefault();

  const rawPayload = readFormPayload();
  const { isValid, errors } = validateSpecimenInput(rawPayload);

  if (!isValid) {
    renderFormErrors(errors);
    showToast("Periksa kembali input yang masih belum valid.", "error");
    return;
  }

  renderFormErrors({});

  const payload = {
    name: rawPayload.name,
    biomeId: Number(rawPayload.biomeId),
    humidity: Number(rawPayload.humidity),
    temperature: Number(rawPayload.temperature),
    curatorEmail: rawPayload.curatorEmail,
    status: rawPayload.status,
    notes: rawPayload.notes || null,
  };

  const editingId = getEditingId();

  try {
    if (editingId) {
      setLoadingState(true, `Menyimpan perubahan untuk ${payload.name}...`);
      const updated = await updateSpecimen(editingId, payload);
      replaceSpecimen(editingId, updated);
      setEditingId(null);
      resetSpecimenForm();
      showToast(`Spesimen "${updated.name}" berhasil diperbarui.`, "success");
    } else {
      setLoadingState(true, `Mendaftarkan spesimen ${payload.name}...`);
      const created = await createSpecimen(payload);
      addSpecimen(created);
      resetSpecimenForm();
      showToast(`Spesimen "${created.name}" berhasil ditambahkan.`, "success");
    }

    refreshDashboard();
  } catch (error) {
    // Error validasi dari server (400) ditampilkan inline di bawah field terkait.
    if (error instanceof ApiRequestError && error.status === 400 && error.errors) {
      renderFormErrors(error.errors);
    }
    showToast(error.message, "error");
  } finally {
    setLoadingState(false);
  }
};

const handleTableAction = async (event) => {
  const actionBtn = event.target.closest("button[data-action]");
  if (!actionBtn) return;

  const { action, id } = actionBtn.dataset;
  const target = getSpecimenById(id);
  if (!target) return;

  if (action === "edit") {
    setEditingId(id);
    populateFormForEdit(target);
    showToast(`Mengedit "${target.name}".`, "info");
    return;
  }

  if (action === "delete") {
    if (!window.confirm(`Hapus spesimen "${target.name}" secara permanen?`)) return;

    try {
      setLoadingState(true, `Menghapus "${target.name}"...`);
      await deleteSpecimen(id);
      const wasEditingThis = String(getEditingId()) === String(id);
      removeSpecimen(id);

      if (wasEditingThis) {
        resetSpecimenForm();
      }

      refreshDashboard();
      showToast(`Spesimen "${target.name}" telah dihapus.`, "success");
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoadingState(false);
    }
  }
};

const handleSync = async () => {
  const ok = await loadAllData("Menyinkronkan data dengan server...");
  if (ok) showToast("Data berhasil disinkronkan dengan server.", "success");
};

const registerEventListeners = () => {
  document.querySelector("#specimen-form").addEventListener("submit", handleFormSubmit);

  document.querySelector("#cancel-edit-btn").addEventListener("click", () => {
    setEditingId(null);
    resetSpecimenForm();
    showToast("Mode edit dibatalkan.", "info");
  });

  document.querySelector("#specimen-tbody").addEventListener("click", handleTableAction);

  document.querySelector("#search-input").addEventListener("input", (event) => {
    setFilter("search", event.target.value);
    renderSpecimenTable(getFilteredSpecimens());
  });

  document.querySelector("#filter-biome").addEventListener("change", (event) => {
    setFilter("biomeId", event.target.value);
    renderSpecimenTable(getFilteredSpecimens());
  });

  document.querySelector("#filter-status").addEventListener("change", (event) => {
    setFilter("status", event.target.value);
    renderSpecimenTable(getFilteredSpecimens());
  });

  document.querySelector("#sync-btn").addEventListener("click", handleSync);
  document.querySelector("#error-retry-btn").addEventListener("click", handleSync);
};

const initApp = async () => {
  registerEventListeners();
  const ok = await loadAllData("Memuat data bio-habitat dari server...");
  if (ok) showToast("Data lab berhasil dimuat dari database.", "success");
};

document.addEventListener("DOMContentLoaded", initApp);
