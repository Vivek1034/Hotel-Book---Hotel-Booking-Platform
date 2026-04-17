import express from "express";
import { body } from "express-validator";

import {
  createRoom,
  deleteRoom,
  getRoomById,
  getRooms,
  updateRoom
} from "../controllers/room.controller.js";
import { adminOnly, protect } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

const router = express.Router();

router.get("/", getRooms);
router.get("/:id", getRoomById);

router.post(
  "/",
  protect,
  adminOnly,
  [
    body("hotelId").notEmpty().withMessage("hotelId is required"),
    body("roomNumber").notEmpty().withMessage("roomNumber is required"),
    body("price").isFloat({ min: 1 }).withMessage("price must be greater than 0"),
    body("maxGuests").isInt({ min: 1 }).withMessage("maxGuests must be at least 1")
  ],
  validate,
  createRoom
);

router.put("/:id", protect, adminOnly, updateRoom);
router.delete("/:id", protect, adminOnly, deleteRoom);

export default router;
