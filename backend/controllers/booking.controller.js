import Stripe from "stripe";

import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import User from "../models/User.js";

const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
};

const getPaymentCurrency = () => {
  return String(process.env.PAYMENT_CURRENCY || "inr").trim().toLowerCase();
};

const normalizeDate = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getDateRange = (startDate, endDate) => {
  const dates = [];
  let current = normalizeDate(startDate);
  const end = normalizeDate(endDate);

  while (current < end) {
    dates.push(new Date(current));
    current = new Date(current.setDate(current.getDate() + 1));
  }

  return dates;
};

const calculateTotalPrice = (checkInDate, checkOutDate, basePrice) => {
  const dates = getDateRange(checkInDate, checkOutDate);
  let total = 0;

  for (const date of dates) {
    const day = new Date(date).getDay();
    const isWeekend = day === 5 || day === 6;
    total += isWeekend ? basePrice * 1.15 : basePrice;
  }

  return {
    nights: dates.length,
    totalPrice: Number(total.toFixed(2))
  };
};

const releaseRoomDates = async (roomId, checkInDate, checkOutDate) => {
  const reservedDates = getDateRange(checkInDate, checkOutDate);
  await Room.findByIdAndUpdate(roomId, {
    $pull: { unavailableDates: { $in: reservedDates } }
  });
};

export const createBooking = async (req, res, next) => {
  try {
    const stripe = getStripe();
    if (!stripe) {
      return res.status(500).json({ message: "Stripe is not configured" });
    }

    const { roomId, checkInDate, checkOutDate } = req.body;

    const checkIn = normalizeDate(checkInDate);
    const checkOut = normalizeDate(checkOutDate);

    if (checkOut <= checkIn) {
      return res.status(400).json({ message: "Check-out must be after check-in" });
    }

    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    const hotel = await Hotel.findById(room.hotelId);
    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    const requestedDates = getDateRange(checkIn, checkOut);

    // Atomic reservation: reserve all requested dates only if none are already reserved.
    const reservedRoom = await Room.findOneAndUpdate(
      {
        _id: roomId,
        unavailableDates: { $nin: requestedDates }
      },
      {
        $addToSet: { unavailableDates: { $each: requestedDates } }
      },
      { new: true }
    );

    if (!reservedRoom) {
      return res.status(409).json({ message: "Room is not available for selected dates" });
    }

    const { nights, totalPrice } = calculateTotalPrice(checkIn, checkOut, room.price);
    const paymentCurrency = getPaymentCurrency();

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(totalPrice * 100),
      currency: paymentCurrency,
      automatic_payment_methods: { enabled: true },
      metadata: {
        roomId: String(room._id),
        userId: String(req.user._id)
      }
    });

    const booking = await Booking.create({
      userId: req.user._id,
      hotelId: hotel._id,
      roomId,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      totalPrice,
      paymentStatus: "pending",
      stripePaymentIntentId: paymentIntent.id,
      nights
    });

    res.status(201).json({
      message: "Booking created. Complete payment to confirm.",
      booking,
      clientSecret: paymentIntent.client_secret
    });
  } catch (error) {
    next(error);
  }
};

export const confirmBookingPayment = async (req, res, next) => {
  try {
    const stripe = getStripe();
    if (!stripe) {
      return res.status(500).json({ message: "Stripe is not configured" });
    }

    const { bookingId } = req.params;
    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (String(booking.userId) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    const intent = await stripe.paymentIntents.retrieve(booking.stripePaymentIntentId);

    if (intent.status === "succeeded") {
      booking.paymentStatus = "paid";
      await booking.save();
      return res.status(200).json({ message: "Payment confirmed", booking });
    }

    booking.paymentStatus = "failed";
    await booking.save();
    await releaseRoomDates(booking.roomId, booking.checkInDate, booking.checkOutDate);

    return res.status(400).json({
      message: "Payment is not successful",
      paymentStatus: intent.status
    });
  } catch (error) {
    next(error);
  }
};

export const getUserBookings = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.role !== "admin" && String(req.user._id) !== id) {
      return res.status(403).json({ message: "Access denied" });
    }

    const bookings = await Booking.find({ userId: id })
      .populate("roomId")
      .populate("hotelId", "name location images")
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  } catch (error) {
    next(error);
  }
};

export const getAllBookings = async (_req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate("userId", "name email")
      .populate("roomId")
      .populate("hotelId", "name location")
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  } catch (error) {
    next(error);
  }
};

export const updateBookingStatus = async (req, res, next) => {
  try {
    const { paymentStatus } = req.body;

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const previousStatus = booking.paymentStatus;
    booking.paymentStatus = paymentStatus;
    await booking.save();

    if (
      (paymentStatus === "failed" || paymentStatus === "refunded" || paymentStatus === "cancelled") &&
      previousStatus !== "failed" &&
      previousStatus !== "refunded" &&
      previousStatus !== "cancelled"
    ) {
      await releaseRoomDates(booking.roomId, booking.checkInDate, booking.checkOutDate);
    }

    res.status(200).json({ message: "Booking status updated", booking });
  } catch (error) {
    next(error);
  }
};

export const cancelBooking = async (req, res, next) => {
  try {
    const stripe = getStripe();
    const { bookingId } = req.params;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (String(booking.userId) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    if (["failed", "refunded", "cancelled"].includes(booking.paymentStatus)) {
      return res.status(400).json({ message: "Booking is already finalized" });
    }

    if (booking.paymentStatus === "paid") {
      if (!stripe) {
        return res.status(500).json({ message: "Stripe is not configured" });
      }

      await stripe.refunds.create({
        payment_intent: booking.stripePaymentIntentId
      });

      booking.paymentStatus = "refunded";
      await booking.save();
      await releaseRoomDates(booking.roomId, booking.checkInDate, booking.checkOutDate);

      return res.status(200).json({ message: "Booking cancelled and payment refunded", booking });
    }

    if (booking.paymentStatus === "pending") {
      if (stripe && booking.stripePaymentIntentId) {
        try {
          const intent = await stripe.paymentIntents.retrieve(booking.stripePaymentIntentId);
          if (["requires_payment_method", "requires_confirmation", "requires_action", "requires_capture", "processing"].includes(intent.status)) {
            await stripe.paymentIntents.cancel(booking.stripePaymentIntentId);
          }
        } catch (_error) {
          // If Stripe cancellation is not possible at this point, we still cancel in the app.
        }
      }

      booking.paymentStatus = "cancelled";
      await booking.save();
      await releaseRoomDates(booking.roomId, booking.checkInDate, booking.checkOutDate);

      return res.status(200).json({ message: "Booking cancelled", booking });
    }

    return res.status(400).json({ message: "Booking cannot be cancelled in current state" });
  } catch (error) {
    next(error);
  }
};

export const getAdminDashboardStats = async (_req, res, next) => {
  try {
    const [totals] = await Booking.aggregate([
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          totalRevenue: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalPrice", 0]
            }
          }
        }
      }
    ]);

    const totalUsers = await User.countDocuments();

    res.status(200).json({
      totalBookings: totals?.totalBookings || 0,
      totalRevenue: Number((totals?.totalRevenue || 0).toFixed(2)),
      totalUsers
    });
  } catch (error) {
    next(error);
  }
};
