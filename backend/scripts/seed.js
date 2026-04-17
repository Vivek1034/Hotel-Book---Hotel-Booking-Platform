import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import User from "../models/User.js";

dotenv.config();

const sampleHotels = [
  {
    name: "The Gateway Marine Drive",
    location: "Mumbai, Maharashtra",
    description: "Sea-facing luxury stay near Marine Drive with modern amenities.",
    amenities: ["WiFi", "Pool", "Gym", "Breakfast", "Airport Shuttle"],
    images: ["https://images.unsplash.com/photo-1566073771259-6a8506099945"],
    rating: 4.7
  },
  {
    name: "Connaught Royale",
    location: "New Delhi, Delhi",
    description: "Business-friendly hotel near Connaught Place and major landmarks.",
    amenities: ["WiFi", "Spa", "Parking", "Restaurant", "Conference Hall"],
    images: ["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267"],
    rating: 4.5
  },
  {
    name: "Bengaluru Tech Park Inn",
    location: "Bengaluru, Karnataka",
    description: "Comfortable city hotel ideal for tech park commuters and families.",
    amenities: ["WiFi", "Parking", "Breakfast", "Gym", "Co-working Space"],
    images: ["https://images.unsplash.com/photo-1445019980597-93fa8acb246c"],
    rating: 4.3
  },
  {
    name: "Pink City Heritage Haveli",
    location: "Jaipur, Rajasthan",
    description: "Traditional Rajasthani architecture with curated cultural experiences.",
    amenities: ["WiFi", "Breakfast", "Pool", "Parking", "Rooftop Dining"],
    images: ["https://images.unsplash.com/photo-1551882547-ff40c63fe5fa"],
    rating: 4.6
  },
  {
    name: "Backwater Breeze Resort",
    location: "Kochi, Kerala",
    description: "Scenic resort close to backwaters with spa and wellness options.",
    amenities: ["WiFi", "Spa", "Pool", "Breakfast", "Boat Tours"],
    images: ["https://images.unsplash.com/photo-1455587734955-081b22074882"],
    rating: 4.4
  },
  {
    name: "Ganga View Residency",
    location: "Varanasi, Uttar Pradesh",
    description: "Riverside stay with easy access to ghats and spiritual circuits.",
    amenities: ["WiFi", "Breakfast", "Airport Pickup", "Family Rooms"],
    images: ["https://images.unsplash.com/photo-1520250497591-112f2f40a3f4"],
    rating: 4.2
  },
  {
    name: "Himalayan Peak Retreat",
    location: "Manali, Himachal Pradesh",
    description: "Mountain retreat with valley views and adventure activities.",
    amenities: ["WiFi", "Parking", "Bonfire", "Mountain View", "Breakfast"],
    images: ["https://images.unsplash.com/photo-1582719478250-c89cae4dc85b"],
    rating: 4.5
  },
  {
    name: "Charminar Comfort Suites",
    location: "Hyderabad, Telangana",
    description: "Modern suites with quick access to old city and IT corridor.",
    amenities: ["WiFi", "Gym", "Parking", "Restaurant", "Family Rooms"],
    images: ["https://images.unsplash.com/photo-1468824357306-a439d58ccb1c"],
    rating: 4.3
  },
  {
    name: "Howrah Riverside Hotel",
    location: "Kolkata, West Bengal",
    description: "Classic Kolkata hospitality near major transit hubs.",
    amenities: ["WiFi", "Breakfast", "Parking", "Banquet Hall"],
    images: ["https://images.unsplash.com/photo-1452626038306-9aae5e071dd3"],
    rating: 4.1
  },
  {
    name: "Goa Shoreline Resort",
    location: "North Goa, Goa",
    description: "Beachside resort for leisure travelers with nightlife access.",
    amenities: ["WiFi", "Pool", "Beach Access", "Bar", "Spa"],
    images: ["https://images.unsplash.com/photo-1470246973918-29a93221c455"],
    rating: 4.6
  },
  {
    name: "Sardar Heritage Palace",
    location: "Udaipur, Rajasthan",
    description: "Lake city heritage hotel with palace-inspired interiors.",
    amenities: ["WiFi", "Pool", "Breakfast", "Lake View", "Parking"],
    images: ["https://images.unsplash.com/photo-1542314831-068cd1dbfeeb"],
    rating: 4.7
  },
  {
    name: "Temple Town Residency",
    location: "Madurai, Tamil Nadu",
    description: "Affordable and clean stay near Meenakshi Temple and market area.",
    amenities: ["WiFi", "Breakfast", "Parking", "Family Rooms"],
    images: ["https://images.unsplash.com/photo-1496417263034-38ec4f0b665a"],
    rating: 4.0
  }
];

const buildRooms = (hotelId, basePrice) => [
  {
    hotelId,
    roomNumber: "101",
    price: basePrice,
    maxGuests: 2,
    amenities: ["WiFi", "Air Conditioning"],
    unavailableDates: []
  },
  {
    hotelId,
    roomNumber: "102",
    price: basePrice + 900,
    maxGuests: 3,
    amenities: ["WiFi", "Air Conditioning", "Balcony"],
    unavailableDates: []
  },
  {
    hotelId,
    roomNumber: "201",
    price: basePrice + 1800,
    maxGuests: 4,
    amenities: ["WiFi", "Air Conditioning", "Kitchenette"],
    unavailableDates: []
  }
];

const seed = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Hotel.deleteMany({}),
      Room.deleteMany({})
    ]);

    const admin = await User.create({
      name: "Admin User",
      email: "admin@hotelbook.com",
      password: "Admin@123",
      role: "admin"
    });

    const user = await User.create({
      name: "Demo User",
      email: "user@hotelbook.com",
      password: "User@123",
      role: "user"
    });

    const createdHotels = await Hotel.insertMany(sampleHotels);

    const basePrices = [
      6500, 5800, 5200, 4800, 5600, 3900,
      4500, 5000, 4200, 7000, 7600, 3600
    ];

    const roomSets = createdHotels.flatMap((hotel, index) =>
      buildRooms(hotel._id, basePrices[index] || 4500)
    );

    await Room.insertMany(roomSets);

    console.log("Seed completed successfully.");
    console.log(`Admin login: ${admin.email} / Admin@123`);
    console.log(`User login: ${user.email} / User@123`);
  } catch (error) {
    console.error("Seed failed:", error.message);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

seed();
