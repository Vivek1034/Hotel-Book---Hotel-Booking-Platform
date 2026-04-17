import express from "express";
import { body } from "express-validator";

import {
  createHotel,
  deleteHotel,
  getHotelById,
  getHotels,
  updateHotel
} from "../controllers/hotel.controller.js";
import { adminOnly, protect } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

const router = express.Router();

router.get("/", getHotels);
router.get("/:id", getHotelById);

router.post(
  "/",
  protect,
  adminOnly,
  [
    body("name").notEmpty().withMessage("Name is required"),
    body("location").notEmpty().withMessage("Location is required"),
    body("description").notEmpty().withMessage("Description is required")
  ],
  validate,
  createHotel
);

router.put("/:id", protect, adminOnly, updateHotel);
router.delete("/:id", protect, adminOnly, deleteHotel);

export default router;
