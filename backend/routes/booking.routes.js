import express from "express";
import { body } from "express-validator";

import {
  cancelBooking,
  confirmBookingPayment,
  createBooking,
  getAdminDashboardStats,
  getAllBookings,
  getUserBookings,
  updateBookingStatus
} from "../controllers/booking.controller.js";
import { adminOnly, protect } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

const router = express.Router();

router.post(
  "/",
  protect,
  [
    body("roomId").notEmpty().withMessage("roomId is required"),
    body("checkInDate").isISO8601().withMessage("checkInDate must be a valid date"),
    body("checkOutDate").isISO8601().withMessage("checkOutDate must be a valid date")
  ],
  validate,
  createBooking
);

router.post("/:bookingId/confirm-payment", protect, confirmBookingPayment);
router.post("/:bookingId/cancel", protect, cancelBooking);
router.get("/user/:id", protect, getUserBookings);

router.get("/admin/all", protect, adminOnly, getAllBookings);
router.get("/admin/stats", protect, adminOnly, getAdminDashboardStats);
router.patch(
  "/:id/status",
  protect,
  adminOnly,
  [
    body("paymentStatus")
      .isIn(["pending", "paid", "failed", "refunded", "cancelled"])
      .withMessage("Invalid paymentStatus")
  ],
  validate,
  updateBookingStatus
);

export default router;
