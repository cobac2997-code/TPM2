require("dotenv").config();
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const BIOMES = [
  { name: "Cloud Forest", description: "Hutan awan: lembap tinggi, suhu sejuk." },
  { name: "Moss Vivarium", description: "Vivarium lumut: teduh dan stabil." },
  { name: "Aquatic Paludarium", description: "Paludarium: separuh air, separuh darat." },
  { name: "Desert Arid", description: "Gurun kering: kelembapan rendah, suhu hangat." },
  { name: "Alpine Rock", description: "Batuan alpin: dingin, drainase cepat." },
];

// [biome, name, humidity, temperature, curatorEmail, status, notes]
const SPECIMENS = [
  ["Cloud Forest", "Nepenthes Rajah #04", 88, 19.5, "aria.botani@terrapulse.lab", "Optimal", "Sphagnum moss hidup + perlite 3:1"],
  ["Cloud Forest", "Nepenthes Lowii #02", 85, 18.0, "aria.botani@terrapulse.lab", "Optimal", "Cahaya tinggi, aliran udara lembut"],
  ["Cloud Forest", "Dracula Vampira", 90, 17.5, "bima.orchid@terrapulse.lab", "Needs Mist", "Pot gantung, kabut 3x sehari"],
  ["Cloud Forest", "Masdevallia Veitchiana", 82, 16.0, "bima.orchid@terrapulse.lab", "Optimal", null],
  ["Cloud Forest", "Rhododendron Jasminiflorum", 78, 20.5, "aria.botani@terrapulse.lab", "Critical", "Daun menguning, cek drainase"],
  ["Moss Vivarium", "Jewel Orchid Macodes", 72, 23.0, "dimas.flora@terrapulse.lab", "Needs Mist", "Substrat pakis cacah + arang aktif"],
  ["Moss Vivarium", "Ludisia Discolor", 75, 22.5, "dimas.flora@terrapulse.lab", "Optimal", null],
  ["Moss Vivarium", "Fittonia Skeleton", 80, 24.0, "citra.moss@terrapulse.lab", "Optimal", "Terarium tertutup"],
  ["Moss Vivarium", "Selaginella Kraussiana", 83, 21.5, "citra.moss@terrapulse.lab", "Optimal", null],
  ["Moss Vivarium", "Pellionia Repens", 70, 23.5, "dimas.flora@terrapulse.lab", "Needs Mist", "Kelembapan turun saat siang"],
  ["Aquatic Paludarium", "Bucephalandra Mini Coin", 94, 24.5, "rehan.aqua@terrapulse.lab", "Critical", "Sensor kabut perlu kalibrasi ulang"],
  ["Aquatic Paludarium", "Anubias Nana Petite", 92, 25.0, "rehan.aqua@terrapulse.lab", "Optimal", "Menempel di akar driftwood"],
  ["Aquatic Paludarium", "Cryptocoryne Wendtii", 90, 26.0, "rehan.aqua@terrapulse.lab", "Optimal", null],
  ["Aquatic Paludarium", "Hydrocotyle Tripartita", 88, 24.0, "sari.hydro@terrapulse.lab", "Needs Mist", "Pertumbuhan menjalar cepat"],
  ["Aquatic Paludarium", "Marsilea Hirsuta", 86, 25.5, "sari.hydro@terrapulse.lab", "Optimal", null],
  ["Desert Arid", "Lithops Karasmontana", 24, 31.5, "nadia.arid@terrapulse.lab", "Optimal", "Pasir silika + pumice 80%"],
  ["Desert Arid", "Haworthia Cooperi", 30, 28.0, "nadia.arid@terrapulse.lab", "Optimal", null],
  ["Desert Arid", "Echinocactus Grusonii", 22, 33.0, "nadia.arid@terrapulse.lab", "Optimal", "Sinar matahari penuh"],
  ["Desert Arid", "Conophytum Bilobum", 26, 29.5, "oka.succ@terrapulse.lab", "Needs Mist", "Fase dormansi, kurangi air"],
  ["Desert Arid", "Euphorbia Obesa", 28, 30.0, "oka.succ@terrapulse.lab", "Critical", "Akar busuk, perlu repotting"],
  ["Alpine Rock", "Edelweiss Leontopodium", 55, 12.0, "putra.alpine@terrapulse.lab", "Optimal", "Media kerikil kasar"],
  ["Alpine Rock", "Sempervivum Arachnoideum", 48, 14.5, "putra.alpine@terrapulse.lab", "Optimal", null],
  ["Alpine Rock", "Saxifraga Paniculata", 52, 13.0, "putra.alpine@terrapulse.lab", "Needs Mist", "Celah batu, drainase cepat"],
  ["Alpine Rock", "Gentiana Verna", 60, 11.5, "putra.alpine@terrapulse.lab", "Optimal", "Suhu malam harus di bawah 10°C"],
];

const main = async () => {
  // Hapus anak dulu (Specimen), lalu induk (Biome), agar seeder bisa dijalankan berulang kali.
  await prisma.specimen.deleteMany();
  await prisma.biome.deleteMany();
  // Reset auto-increment supaya ID selalu mulai dari 1 setiap seeding.
  await prisma.$executeRawUnsafe("ALTER TABLE specimens AUTO_INCREMENT = 1");
  await prisma.$executeRawUnsafe("ALTER TABLE biomes AUTO_INCREMENT = 1");

  const biomeIdByName = {};
  for (const biome of BIOMES) {
    const created = await prisma.biome.create({ data: biome });
    biomeIdByName[created.name] = created.id;
  }

  await prisma.specimen.createMany({
    data: SPECIMENS.map(([biomeName, name, humidity, temperature, curatorEmail, status, notes]) => ({
      name,
      humidity,
      temperature,
      curatorEmail,
      status,
      notes,
      biomeId: biomeIdByName[biomeName],
    })),
  });

  const [biomeCount, specimenCount] = await Promise.all([
    prisma.biome.count(),
    prisma.specimen.count(),
  ]);
  console.log(`Seed selesai: ${biomeCount} biome, ${specimenCount} specimen.`);
};

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
