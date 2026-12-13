const express = require("express");
const controller = require("../controllers/biomeController");
const {
  validateId,
  validateBiomeCreate,
  validateBiomePatch,
} = require("../middlewares/validator");

const router = express.Router();

router.get("/", controller.getAllBiomes);
router.get("/:id", validateId, controller.getBiomeById);
router.post("/", validateBiomeCreate, controller.createBiome);
router.put("/:id", validateId, validateBiomeCreate, controller.updateBiome);
router.patch("/:id", validateId, validateBiomePatch, controller.updateBiome);
router.delete("/:id", validateId, controller.deleteBiome);

module.exports = router;
