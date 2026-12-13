require("dotenv").config();

const parseOrigins = (value) =>
  (value || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const corsOrigins = parseOrigins(process.env.CORS_ORIGINS);

module.exports = {
  port: Number(process.env.PORT) || 3000,
  // Kosong = izinkan semua origin (mode development).
  corsOrigins,
  specimenStatuses: ["Optimal", "Needs Mist", "Critical"],
};
