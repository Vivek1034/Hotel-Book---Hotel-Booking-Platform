import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";
import request from "supertest";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret";
process.env.FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || "test_cloud";
process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || "test_key";
process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || "test_secret";

const cloudinaryMock = {
  api: {
    delete_resources: jest.fn()
  }
};

const adminUser = {
  _id: "507f1f77bcf86cd799439021",
  role: "admin"
};

const userModelMock = {
  findById: jest.fn(() => ({
    select: jest.fn().mockResolvedValue(adminUser)
  }))
};

const hotelModelMock = {
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
  find: jest.fn(() => ({ sort: jest.fn().mockResolvedValue([]) }))
};

const roomModelMock = {
  deleteMany: jest.fn(),
  find: jest.fn().mockResolvedValue([])
};

await jest.unstable_mockModule("../config/cloudinary.js", () => ({
  default: cloudinaryMock
}));

await jest.unstable_mockModule("../models/User.js", () => ({
  default: userModelMock
}));

await jest.unstable_mockModule("../models/Hotel.js", () => ({
  default: hotelModelMock
}));

await jest.unstable_mockModule("../models/Room.js", () => ({
  default: roomModelMock
}));

const { default: app } = await import("../app.js");

const makeAdminToken = () => jwt.sign({ id: adminUser._id, role: "admin" }, process.env.JWT_SECRET);

describe("Hotel Cloudinary cleanup integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("deletes removed Cloudinary images when hotel images are replaced", async () => {
    const oldCloudinary = "https://res.cloudinary.com/demo/image/upload/v1700000000/hotel-book/hotels/old-image.jpg";
    const keepCloudinary = "https://res.cloudinary.com/demo/image/upload/v1700000000/hotel-book/hotels/keep-image.jpg";
    const newCloudinary = "https://res.cloudinary.com/demo/image/upload/v1700000000/hotel-book/hotels/new-image.jpg";

    hotelModelMock.findById.mockResolvedValue({
      _id: "hotel_1",
      name: "Test Hotel",
      location: "NY",
      description: "Desc",
      amenities: ["WiFi"],
      images: [oldCloudinary, keepCloudinary],
      rating: 4.5
    });

    hotelModelMock.findByIdAndUpdate.mockResolvedValue({
      _id: "hotel_1",
      images: [keepCloudinary, newCloudinary]
    });

    cloudinaryMock.api.delete_resources.mockResolvedValue({ deleted: {} });

    const response = await request(app)
      .put("/api/hotels/hotel_1")
      .set("Authorization", `Bearer ${makeAdminToken()}`)
      .send({
        name: "Test Hotel",
        location: "NY",
        description: "Desc",
        amenities: ["WiFi"],
        images: [keepCloudinary, newCloudinary],
        rating: 4.5
      });

    expect(response.statusCode).toBe(200);
    expect(cloudinaryMock.api.delete_resources).toHaveBeenCalledWith(
      ["hotel-book/hotels/old-image"],
      { resource_type: "image" }
    );
  });

  test("deletes all Cloudinary images before deleting hotel", async () => {
    const img1 = "https://res.cloudinary.com/demo/image/upload/v1700000000/hotel-book/hotels/img-1.jpg";
    const img2 = "https://res.cloudinary.com/demo/image/upload/v1700000000/hotel-book/hotels/img-2.png";

    hotelModelMock.findById.mockResolvedValue({
      _id: "hotel_2",
      images: [img1, img2]
    });

    cloudinaryMock.api.delete_resources.mockResolvedValue({ deleted: {} });
    hotelModelMock.findByIdAndDelete.mockResolvedValue({ _id: "hotel_2" });
    roomModelMock.deleteMany.mockResolvedValue({ deletedCount: 2 });

    const response = await request(app)
      .delete("/api/hotels/hotel_2")
      .set("Authorization", `Bearer ${makeAdminToken()}`);

    expect(response.statusCode).toBe(200);
    expect(cloudinaryMock.api.delete_resources).toHaveBeenCalledWith(
      ["hotel-book/hotels/img-1", "hotel-book/hotels/img-2"],
      { resource_type: "image" }
    );
    expect(hotelModelMock.findByIdAndDelete).toHaveBeenCalledWith("hotel_2");
    expect(roomModelMock.deleteMany).toHaveBeenCalledWith({ hotelId: "hotel_2" });
  });

  test("rolls back hotel update if Cloudinary cleanup fails after DB update", async () => {
    const oldCloudinary = "https://res.cloudinary.com/demo/image/upload/v1700000000/hotel-book/hotels/old-image.jpg";
    const newCloudinary = "https://res.cloudinary.com/demo/image/upload/v1700000000/hotel-book/hotels/new-image.jpg";

    const existingHotel = {
      _id: "hotel_3",
      name: "Rollback Hotel",
      location: "LA",
      description: "Original",
      amenities: ["WiFi", "Pool"],
      images: [oldCloudinary],
      rating: 4.2
    };

    hotelModelMock.findById.mockResolvedValue(existingHotel);

    hotelModelMock.findByIdAndUpdate
      .mockResolvedValueOnce({
        _id: "hotel_3",
        name: "Updated Hotel",
        location: "LA",
        description: "Updated",
        amenities: ["WiFi", "Pool"],
        images: [newCloudinary],
        rating: 4.6
      })
      .mockResolvedValueOnce(existingHotel);

    cloudinaryMock.api.delete_resources.mockRejectedValue(new Error("Cloudinary unavailable"));

    const response = await request(app)
      .put("/api/hotels/hotel_3")
      .set("Authorization", `Bearer ${makeAdminToken()}`)
      .send({
        name: "Updated Hotel",
        location: "LA",
        description: "Updated",
        amenities: ["WiFi", "Pool"],
        images: [newCloudinary],
        rating: 4.6
      });

    expect(response.statusCode).toBe(502);
    expect(response.body.message).toBe("Hotel update rolled back because image cleanup failed");
    expect(hotelModelMock.findByIdAndUpdate).toHaveBeenCalledTimes(2);
    expect(hotelModelMock.findByIdAndUpdate).toHaveBeenNthCalledWith(
      2,
      "hotel_3",
      expect.objectContaining({
        name: "Rollback Hotel",
        images: [oldCloudinary],
        rating: 4.2
      }),
      expect.any(Object)
    );
  });
});
