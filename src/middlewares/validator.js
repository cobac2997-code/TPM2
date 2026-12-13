const { specimenStatuses } = require("../config/app.config");
const { ApiError } = require("../utils/response");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const fail = (errors) => {
  throw new ApiError(400, "Validasi gagal. Periksa kembali input Anda.", errors);
};

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

// Aturan per field. `normalize` mengembalikan nilai bersih atau melempar string pesan error.
const specimenRules = {
  name: {
    required: true,
    normalize: (v) => {
      if (typeof v !== "string" || v.trim().length < 3 || v.trim().length > 120) {
        throw "Nama spesimen harus 3-120 karakter.";
      }
      return v.trim();
    },
  },
  biomeId: {
    required: true,
    normalize: (v) => {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1) throw "biomeId harus berupa bilangan bulat positif.";
      return n;
    },
  },
  humidity: {
    required: true,
    normalize: (v) => {
      const n = typeof v === "string" && v.trim() === "" ? NaN : Number(v);
      if (!Number.isInteger(n) || n < 10 || n > 100) {
        throw "Kelembapan harus bilangan bulat antara 10 - 100.";
      }
      return n;
    },
  },
  temperature: {
    required: true,
    normalize: (v) => {
      const n = typeof v === "string" && v.trim() === "" ? NaN : Number(v);
      if (!Number.isFinite(n) || n < 5 || n > 45) throw "Suhu harus antara 5 - 45 °C.";
      return n;
    },
  },
  curatorEmail: {
    required: true,
    normalize: (v) => {
      if (typeof v !== "string" || !EMAIL_PATTERN.test(v.trim()) || v.trim().length > 120) {
        throw "Email kurator tidak valid.";
      }
      return v.trim();
    },
  },
  status: {
    required: true,
    normalize: (v) => {
      if (!specimenStatuses.includes(v)) {
        throw `Status harus salah satu dari: ${specimenStatuses.join(", ")}.`;
      }
      return v;
    },
  },
  notes: {
    required: false,
    normalize: (v) => {
      if (v === null || v === "") return null;
      if (typeof v !== "string" || v.length > 255) throw "Catatan maksimal 255 karakter.";
      return v.trim();
    },
  },
};

const biomeRules = {
  name: {
    required: true,
    normalize: (v) => {
      if (typeof v !== "string" || v.trim().length < 2 || v.trim().length > 80) {
        throw "Nama bioma harus 2-80 karakter.";
      }
      return v.trim();
    },
  },
  description: {
    required: false,
    normalize: (v) => {
      if (v === null || v === "") return null;
      if (typeof v !== "string" || v.length > 255) throw "Deskripsi maksimal 255 karakter.";
      return v.trim();
    },
  },
};

// Hanya field yang dikenal yang diteruskan ke controller (mencegah mass assignment).
// partial=true (PATCH): field boleh tidak dikirim, tetapi body tidak boleh kosong.
const buildBodyValidator = (rules, { partial = false } = {}) => (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) fail({ body: "Body request harus berupa objek JSON." });

    const errors = {};
    const clean = {};

    for (const [field, rule] of Object.entries(rules)) {
      const value = req.body[field];
      if (value === undefined) {
        if (rule.required && !partial) errors[field] = "Field ini wajib diisi.";
        continue;
      }
      try {
        clean[field] = rule.normalize(value);
      } catch (message) {
        if (typeof message !== "string") throw message;
        errors[field] = message;
      }
    }

    if (Object.keys(errors).length > 0) fail(errors);
    if (partial && Object.keys(clean).length === 0) {
      fail({ body: "Kirim minimal satu field yang ingin diperbarui." });
    }

    req.validated = clean;
    next();
  } catch (error) {
    next(error);
  }
};

const validateId = (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return next(new ApiError(400, "ID harus berupa bilangan bulat positif.", { id: req.params.id }));
  }
  req.params.id = id;
  next();
};

const validateSpecimenQuery = (req, res, next) => {
  const { biomeId, status } = req.query;
  const errors = {};

  if (biomeId !== undefined && (!Number.isInteger(Number(biomeId)) || Number(biomeId) < 1)) {
    errors.biomeId = "biomeId harus berupa bilangan bulat positif.";
  }
  if (status !== undefined && !specimenStatuses.includes(status)) {
    errors.status = `Status harus salah satu dari: ${specimenStatuses.join(", ")}.`;
  }

  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, "Query parameter tidak valid.", errors));
  }
  next();
};

module.exports = {
  validateId,
  validateSpecimenQuery,
  validateSpecimenCreate: buildBodyValidator(specimenRules),
  validateSpecimenPatch: buildBodyValidator(specimenRules, { partial: true }),
  validateBiomeCreate: buildBodyValidator(biomeRules),
  validateBiomePatch: buildBodyValidator(biomeRules, { partial: true }),
};
