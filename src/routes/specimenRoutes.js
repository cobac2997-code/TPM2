const express = require("express");
const controller = require("../controllers/specimenController");
const {
  validateId,
  validateSpecimenQuery,
  validateSpecimenCreate,
  validateSpecimenPatch,
} = require("../middlewares/validator");

const router = express.Router();

router.get("/", validateSpecimenQuery, controller.getAllSpecimens);
router.get("/:id", validateId, controller.getSpecimenById);
router.post("/", validateSpecimenCreate, controller.createSpecimen);
router.put("/:id", validateId, validateSpecimenCreate, controller.updateSpecimen);
router.patch("/:id", validateId, validateSpecimenPatch, controller.updateSpecimen);
router.delete("/:id", validateId, controller.deleteSpecimen);

module.exports = router;
