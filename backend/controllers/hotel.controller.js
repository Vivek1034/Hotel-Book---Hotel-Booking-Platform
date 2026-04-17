import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import cloudinary from "../config/cloudinary.js";

const getCloudinaryPublicIdFromUrl = (imageUrl) => {
  try {
    const parsed = new URL(imageUrl);
    if (!parsed.hostname.includes("res.cloudinary.com")) return null;

    const parts = parsed.pathname.split("/").filter(Boolean);
    const uploadIndex = parts.indexOf("upload");
    if (uploadIndex === -1) return null;

    let publicIdParts = parts.slice(uploadIndex + 1);
    if (publicIdParts[0] && /^v\d+$/.test(publicIdParts[0])) {
      publicIdParts = publicIdParts.slice(1);
    }

    if (!publicIdParts.length) return null;

    const last = publicIdParts.pop();
    const withoutExtension = last.replace(/\.[^.]+$/, "");
    publicIdParts.push(withoutExtension);

    return publicIdParts.join("/");
  } catch (_error) {
    return null;
  }
};

const deleteCloudinaryImagesByUrls = async (images, options = {}) => {
  const { throwOnError = false } = options;

  if (!Array.isArray(images) || !images.length) return;
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) return;

  const publicIds = images
    .map((url) => getCloudinaryPublicIdFromUrl(url))
    .filter(Boolean);

  if (!publicIds.length) return;

  try {
    await cloudinary.api.delete_resources(publicIds, { resource_type: "image" });
  } catch (error) {
    if (throwOnError) {
      throw error;
    }
    console.warn("Cloudinary cleanup warning:", error.message);
  }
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

const isRoomAvailable = (room, checkInDate, checkOutDate) => {
  if (!checkInDate || !checkOutDate) return true;
  const requestedDates = getDateRange(checkInDate, checkOutDate).map((d) => d.getTime());
  const unavailable = room.unavailableDates.map((d) => new Date(d).setHours(0, 0, 0, 0));
  return requestedDates.every((d) => !unavailable.includes(d));
};

export const getHotels = async (req, res, next) => {
  try {
    const {
      location,
      minPrice,
      maxPrice,
      checkInDate,
      checkOutDate,
      amenities,
      minRating
    } = req.query;

    const hotelFilter = {};

    if (location) {
      hotelFilter.location = { $regex: location, $options: "i" };
    }

    if (amenities) {
      const parsedAmenities = amenities.split(",").map((item) => item.trim());
      hotelFilter.amenities = { $all: parsedAmenities };
    }

    if (minRating) {
      hotelFilter.rating = { $gte: Number(minRating) };
    }

    const hotels = await Hotel.find(hotelFilter).sort({ createdAt: -1 });

    const enrichedHotels = [];
    for (const hotel of hotels) {
      const rooms = await Room.find({ hotelId: hotel._id });
      const filteredRooms = rooms.filter((room) => {
        const matchMin = minPrice ? room.price >= Number(minPrice) : true;
        const matchMax = maxPrice ? room.price <= Number(maxPrice) : true;
        const available = isRoomAvailable(room, checkInDate, checkOutDate);
        return matchMin && matchMax && available;
      });

      if (filteredRooms.length > 0 || (!minPrice && !maxPrice && !checkInDate && !checkOutDate)) {
        const cheapestRoom = rooms.length
          ? Math.min(...rooms.map((room) => room.price))
          : null;

        enrichedHotels.push({
          ...hotel.toObject(),
          roomsCount: rooms.length,
          availableRoomsCount: filteredRooms.length,
          startingPrice: cheapestRoom
        });
      }
    }

    res.status(200).json(enrichedHotels);
  } catch (error) {
    next(error);
  }
};

export const getHotelById = async (req, res, next) => {
  try {
    const { checkInDate, checkOutDate } = req.query;
    const hotel = await Hotel.findById(req.params.id);

    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    const rooms = await Room.find({ hotelId: hotel._id });
    const roomsWithAvailability = rooms.map((room) => ({
      ...room.toObject(),
      isAvailable: isRoomAvailable(room, checkInDate, checkOutDate)
    }));

    res.status(200).json({ hotel, rooms: roomsWithAvailability });
  } catch (error) {
    next(error);
  }
};

export const createHotel = async (req, res, next) => {
  try {
    const hotel = await Hotel.create(req.body);
    res.status(201).json(hotel);
  } catch (error) {
    next(error);
  }
};

export const updateHotel = async (req, res, next) => {
  try {
    const existingHotel = await Hotel.findById(req.params.id);
    if (!existingHotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    const previousImages = Array.isArray(existingHotel.images) ? existingHotel.images : [];
    const nextImages = Array.isArray(req.body.images) ? req.body.images : previousImages;
    const rollbackPayload = {
      name: existingHotel.name,
      location: existingHotel.location,
      description: existingHotel.description,
      amenities: existingHotel.amenities,
      images: previousImages,
      rating: existingHotel.rating
    };

    const hotel = await Hotel.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    const removedImages = previousImages.filter((image) => !nextImages.includes(image));
    try {
      await deleteCloudinaryImagesByUrls(removedImages, { throwOnError: true });
    } catch (cleanupError) {
      await Hotel.findByIdAndUpdate(req.params.id, rollbackPayload, {
        new: true,
        runValidators: true
      });

      return res.status(502).json({
        message: "Hotel update rolled back because image cleanup failed"
      });
    }

    res.status(200).json(hotel);
  } catch (error) {
    next(error);
  }
};

export const deleteHotel = async (req, res, next) => {
  try {
    const hotel = await Hotel.findById(req.params.id);

    if (!hotel) {
      return res.status(404).json({ message: "Hotel not found" });
    }

    try {
      await deleteCloudinaryImagesByUrls(hotel.images || [], { throwOnError: true });
    } catch (_cleanupError) {
      return res.status(502).json({
        message: "Hotel deletion aborted because image cleanup failed"
      });
    }

    await Hotel.findByIdAndDelete(req.params.id);

    await Room.deleteMany({ hotelId: hotel._id });

    res.status(200).json({ message: "Hotel and related rooms deleted" });
  } catch (error) {
    next(error);
  }
};
