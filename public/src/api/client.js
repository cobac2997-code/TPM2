/**
 * Klien REST API TerraPulse (fetch + async/await).
 * Menggantikan simulasi asyncSim.js dari Week 1.
 */

// Jika UI dibuka dari server Express (port 3000) pakai path relatif;
// jika dibuka dari Live Server / port lain, arahkan ke server API.
// Bisa dioverride lewat: <script>window.TERRAPULSE_API_BASE = "http://host:port/api"</script>
const API_BASE =
  window.TERRAPULSE_API_BASE ||
  (window.location.port === "3000" ? "/api" : "http://localhost:3000/api");

export class ApiRequestError extends Error {
  constructor(message, status = 0, errors = null) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.errors = errors;
  }
}

const request = async (path, { method = "GET", body } = {}) => {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiRequestError(
      "Tidak dapat terhubung ke server. Pastikan backend (npm start) dan MySQL sedang berjalan."
    );
  }

  if (response.status === 204) return null;

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Respons bukan JSON; ditangani di bawah.
  }

  if (!response.ok) {
    throw new ApiRequestError(
      payload?.message || `Server mengembalikan status ${response.status}.`,
      response.status,
      payload?.errors || null
    );
  }

  return payload?.data ?? null;
};

export const fetchBiomes = () => request("/biomes");
export const fetchSpecimens = () => request("/specimens");
export const createSpecimen = (data) => request("/specimens", { method: "POST", body: data });
export const updateSpecimen = (id, data) =>
  request(`/specimens/${id}`, { method: "PUT", body: data });
export const deleteSpecimen = (id) => request(`/specimens/${id}`, { method: "DELETE" });
