import Room from "../models/Room.js";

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

const isRoomAvailable = (room, checkInDate, checkOutDate) => {
  if (!checkInDate || !checkOutDate) return true;
  const requestedDates = getDateRange(checkInDate, checkOutDate).map((d) => d.getTime());
  const unavailable = room.unavailableDates.map((d) => new Date(d).setHours(0, 0, 0, 0));
  return requestedDates.every((d) => !unavailable.includes(d));
};

export const getRooms = async (req, res, next) => {
  try {
    const { hotelId, minPrice, maxPrice, guests, amenities, checkInDate, checkOutDate } = req.query;

    const filter = {};

    if (hotelId) filter.hotelId = hotelId;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (guests) filter.maxGuests = { $gte: Number(guests) };
    if (amenities) {
      filter.amenities = { $all: amenities.split(",").map((item) => item.trim()) };
    }

    const rooms = await Room.find(filter).populate("hotelId", "name location");
    const roomsWithAvailability = rooms.map((room) => ({
      ...room.toObject(),
      isAvailable: isRoomAvailable(room, checkInDate, checkOutDate)
    }));

    const result = checkInDate && checkOutDate
      ? roomsWithAvailability.filter((room) => room.isAvailable)
      : roomsWithAvailability;

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getRoomById = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id).populate("hotelId", "name location");
    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }
    res.status(200).json(room);
  } catch (error) {
    next(error);
  }
};

export const createRoom = async (req, res, next) => {
  try {
    const room = await Room.create(req.body);
    res.status(201).json(room);
  } catch (error) {
    next(error);
  }
};

export const updateRoom = async (req, res, next) => {
  try {
    const room = await Room.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    res.status(200).json(room);
  } catch (error) {
    next(error);
  }
};

export const deleteRoom = async (req, res, next) => {
  try {
    const room = await Room.findByIdAndDelete(req.params.id);

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    res.status(200).json({ message: "Room deleted" });
  } catch (error) {
    next(error);
  }
};
