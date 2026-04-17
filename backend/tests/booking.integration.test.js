import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";
import request from "supertest";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret";
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_mocked";
process.env.FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

const stripeMock = {
  paymentIntents: {
    create: jest.fn(),
    retrieve: jest.fn(),
    cancel: jest.fn()
  },
  refunds: {
    create: jest.fn()
  }
};

const StripeCtor = jest.fn(() => stripeMock);

const mockedUser = {
  _id: "507f1f77bcf86cd799439011",
  role: "user"
};

const userModelMock = {
  findById: jest.fn(() => ({
    select: jest.fn().mockResolvedValue(mockedUser)
  })),
  countDocuments: jest.fn()
};

const bookingModelMock = {
  findById: jest.fn(),
  create: jest.fn(),
  aggregate: jest.fn()
};

const roomModelMock = {
  findById: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findByIdAndUpdate: jest.fn()
};

const hotelModelMock = {
  findById: jest.fn()
};

await jest.unstable_mockModule("stripe", () => ({
  default: StripeCtor
}));

await jest.unstable_mockModule("../models/User.js", () => ({
  default: userModelMock
}));

await jest.unstable_mockModule("../models/Booking.js", () => ({
  default: bookingModelMock
}));

await jest.unstable_mockModule("../models/Room.js", () => ({
  default: roomModelMock
}));

await jest.unstable_mockModule("../models/Hotel.js", () => ({
  default: hotelModelMock
}));

const { default: app } = await import("../app.js");

const makeToken = () => {
  return jwt.sign({ id: mockedUser._id, role: "user" }, process.env.JWT_SECRET);
};

describe("Booking integration with mocked Stripe", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("prevents date overlap booking when room already reserved", async () => {
    roomModelMock.findById.mockResolvedValue({
      _id: "room_1",
      hotelId: "hotel_1",
      price: 200
    });

    hotelModelMock.findById.mockResolvedValue({
      _id: "hotel_1"
    });

    roomModelMock.findOneAndUpdate.mockResolvedValue(null);

    const response = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${makeToken()}`)
      .send({
        roomId: "room_1",
        checkInDate: "2026-05-10",
        checkOutDate: "2026-05-12"
      });

    expect(response.statusCode).toBe(409);
    expect(response.body.message).toBe("Room is not available for selected dates");
    expect(stripeMock.paymentIntents.create).not.toHaveBeenCalled();
  });

  test("refunds a paid booking on cancellation using Stripe", async () => {
    const bookingDoc = {
      _id: "booking_1",
      userId: mockedUser._id,
      roomId: "room_7",
      stripePaymentIntentId: "pi_123",
      checkInDate: new Date("2026-06-10"),
      checkOutDate: new Date("2026-06-12"),
      paymentStatus: "paid",
      save: jest.fn().mockResolvedValue(true)
    };

    bookingModelMock.findById.mockResolvedValue(bookingDoc);
    stripeMock.refunds.create.mockResolvedValue({ id: "re_123" });
    roomModelMock.findByIdAndUpdate.mockResolvedValue({ _id: "room_7" });

    const response = await request(app)
      .post("/api/bookings/booking_1/cancel")
      .set("Authorization", `Bearer ${makeToken()}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Booking cancelled and payment refunded");
    expect(stripeMock.refunds.create).toHaveBeenCalledWith({ payment_intent: "pi_123" });
    expect(bookingDoc.paymentStatus).toBe("refunded");
    expect(bookingDoc.save).toHaveBeenCalled();
    expect(roomModelMock.findByIdAndUpdate).toHaveBeenCalled();
  });
});
