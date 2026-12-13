const prisma = require("../utils/prismaClient");
const { ApiError, sendSuccess, sendCreated, sendNoContent } = require("../utils/response");

const withBiome = { biome: { select: { id: true, name: true } } };

// Pastikan biomeId yang dikirim benar-benar ada sebelum create/update.
const assertBiomeExists = async (biomeId) => {
  if (biomeId === undefined) return;
  const biome = await prisma.biome.findUnique({ where: { id: biomeId }, select: { id: true } });
  if (!biome) {
    throw new ApiError(400, "Validasi gagal. Periksa kembali input Anda.", {
      biomeId: `Bioma dengan ID ${biomeId} tidak ditemukan.`,
    });
  }
};

const getAllSpecimens = async (req, res, next) => {
  try {
    const { search, biomeId, status } = req.query;
    const keyword = typeof search === "string" ? search.trim() : "";

    const specimens = await prisma.specimen.findMany({
      where: {
        ...(biomeId !== undefined && { biomeId: Number(biomeId) }),
        ...(status !== undefined && { status }),
        ...(keyword && {
          OR: [
            { name: { contains: keyword } },
            { curatorEmail: { contains: keyword } },
            { biome: { name: { contains: keyword } } },
          ],
        }),
      },
      include: withBiome,
      orderBy: { id: "asc" },
    });

    sendSuccess(res, specimens, "Daftar spesimen berhasil diambil");
  } catch (error) {
    next(error);
  }
};

const getSpecimenById = async (req, res, next) => {
  try {
    const specimen = await prisma.specimen.findUnique({
      where: { id: req.params.id },
      include: withBiome,
    });
    if (!specimen) throw new ApiError(404, `Spesimen dengan ID ${req.params.id} tidak ditemukan.`);
    sendSuccess(res, specimen, "Detail spesimen berhasil diambil");
  } catch (error) {
    next(error);
  }
};

const createSpecimen = async (req, res, next) => {
  try {
    await assertBiomeExists(req.validated.biomeId);
    const specimen = await prisma.specimen.create({ data: req.validated, include: withBiome });
    sendCreated(res, specimen, "Spesimen berhasil ditambahkan");
  } catch (error) {
    next(error);
  }
};

const updateSpecimen = async (req, res, next) => {
  try {
    await assertBiomeExists(req.validated.biomeId);
    const specimen = await prisma.specimen.update({
      where: { id: req.params.id },
      data: req.validated,
      include: withBiome,
    });
    sendSuccess(res, specimen, "Spesimen berhasil diperbarui");
  } catch (error) {
    next(error);
  }
};

const deleteSpecimen = async (req, res, next) => {
  try {
    await prisma.specimen.delete({ where: { id: req.params.id } });
    sendNoContent(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllSpecimens,
  getSpecimenById,
  createSpecimen,
  updateSpecimen,
  deleteSpecimen,
};
