import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
  {
    hotelId: { type: mongoose.Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    roomNumber: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 1 },
    maxGuests: { type: Number, required: true, min: 1 },
    amenities: [{ type: String }],
    unavailableDates: [{ type: Date, index: true }]
  },
  { timestamps: true }
);

roomSchema.index({ hotelId: 1, roomNumber: 1 }, { unique: true });

const Room = mongoose.model("Room", roomSchema);
export default Room;
