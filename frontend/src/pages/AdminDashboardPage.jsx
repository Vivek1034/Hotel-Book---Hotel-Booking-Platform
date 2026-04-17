import { useEffect, useState } from "react";

import Loader from "../components/Loader";
import api from "../services/api";
import { formatINR } from "../utils/currency";

const initialHotel = {
  name: "",
  location: "",
  description: "",
  amenities: "WiFi,Pool",
  images: "",
  rating: 4
};

const initialRoom = {
  hotelId: "",
  roomNumber: "",
  price: "",
  maxGuests: "",
  amenities: "WiFi"
};

const AdminDashboardPage = () => {
  const [stats, setStats] = useState({ totalBookings: 0, totalRevenue: 0, totalUsers: 0 });
  const [hotels, setHotels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [hotelForm, setHotelForm] = useState(initialHotel);
  const [roomForm, setRoomForm] = useState(initialRoom);
  const [editingHotelId, setEditingHotelId] = useState("");
  const [editingRoomId, setEditingRoomId] = useState("");

  const [message, setMessage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, hotelsRes, bookingsRes, roomsRes] = await Promise.all([
        api.get("/bookings/admin/stats"),
        api.get("/hotels"),
        api.get("/bookings/admin/all"),
        api.get("/rooms")
      ]);

      setStats(statsRes.data);
      setHotels(hotelsRes.data);
      setBookings(bookingsRes.data);
      setRooms(roomsRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addHotel = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      const payload = {
        ...hotelForm,
        amenities: hotelForm.amenities.split(",").map((i) => i.trim()).filter(Boolean),
        images: hotelForm.images
          ? hotelForm.images.split(",").map((i) => i.trim()).filter(Boolean)
          : []
      };

      if (editingHotelId) {
        await api.put(`/hotels/${editingHotelId}`, payload);
      } else {
        await api.post("/hotels", payload);
      }

      setHotelForm(initialHotel);
      setEditingHotelId("");
      await loadData();
      setMessage(editingHotelId ? "Hotel updated successfully" : "Hotel added successfully");
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not save hotel");
    }
  };

  const startEditHotel = (hotel) => {
    setEditingHotelId(hotel._id);
    setHotelForm({
      name: hotel.name || "",
      location: hotel.location || "",
      description: hotel.description || "",
      amenities: Array.isArray(hotel.amenities) ? hotel.amenities.join(",") : "",
      images: Array.isArray(hotel.images) ? hotel.images.join(",") : "",
      rating: hotel.rating || 4
    });
  };

  const resetHotelForm = () => {
    setEditingHotelId("");
    setHotelForm(initialHotel);
  };

  const deleteHotel = async (hotelId) => {
    try {
      setMessage("");
      await api.delete(`/hotels/${hotelId}`);
      await loadData();
      setMessage("Hotel deleted successfully");
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not delete hotel");
    }
  };

  const uploadHotelImage = async (file) => {
    try {
      setUploadingImage(true);
      setMessage("");

      const formData = new FormData();
      formData.append("image", file);

      const { data } = await api.post("/uploads/image", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });

      setHotelForm((prev) => {
        const existing = prev.images
          ? prev.images.split(",").map((i) => i.trim()).filter(Boolean)
          : [];
        return {
          ...prev,
          images: [...existing, data.url].join(",")
        };
      });

      setMessage("Image uploaded. Save the hotel to persist it.");
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not upload image");
    } finally {
      setUploadingImage(false);
    }
  };

  const addRoom = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      const payload = {
        ...roomForm,
        price: Number(roomForm.price),
        maxGuests: Number(roomForm.maxGuests),
        amenities: roomForm.amenities.split(",").map((i) => i.trim()).filter(Boolean)
      };

      if (editingRoomId) {
        await api.put(`/rooms/${editingRoomId}`, payload);
      } else {
        await api.post("/rooms", payload);
      }

      setRoomForm(initialRoom);
      setEditingRoomId("");
      await loadData();
      setMessage(editingRoomId ? "Room updated successfully" : "Room added successfully");
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not save room");
    }
  };

  const startEditRoom = (room) => {
    setEditingRoomId(room._id);
    setRoomForm({
      hotelId: room.hotelId?._id || room.hotelId || "",
      roomNumber: room.roomNumber || "",
      price: room.price || "",
      maxGuests: room.maxGuests || "",
      amenities: Array.isArray(room.amenities) ? room.amenities.join(",") : ""
    });
  };

  const resetRoomForm = () => {
    setEditingRoomId("");
    setRoomForm(initialRoom);
  };

  const deleteRoom = async (roomId) => {
    try {
      setMessage("");
      await api.delete(`/rooms/${roomId}`);
      await loadData();
      setMessage("Room deleted successfully");
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not delete room");
    }
  };

  const updateBookingStatus = async (bookingId, paymentStatus) => {
    try {
      setMessage("");
      await api.patch(`/bookings/${bookingId}/status`, { paymentStatus });
      await loadData();
      setMessage("Booking status updated");
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not update booking status");
    }
  };

  const cancelBooking = async (bookingId) => {
    try {
      setMessage("");
      await api.post(`/bookings/${bookingId}/cancel`);
      await loadData();
      setMessage("Booking cancelled successfully");
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not cancel booking");
    }
  };

  if (loading) return <Loader text="Loading admin dashboard..." />;

  return (
    <div className="container py-4">
      <h1 className="h3 mb-4">Admin Dashboard</h1>
      {message && <div className="alert alert-info">{message}</div>}

      <section className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card p-3 border-0 shadow-sm">
            <h6>Total Bookings</h6>
            <h3>{stats.totalBookings}</h3>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card p-3 border-0 shadow-sm">
            <h6>Total Revenue</h6>
            <h3>{formatINR(stats.totalRevenue)}</h3>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card p-3 border-0 shadow-sm">
            <h6>Total Users</h6>
            <h3>{stats.totalUsers}</h3>
          </div>
        </div>
      </section>

      <section className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="card border-0 shadow-sm p-3">
            <h5>{editingHotelId ? "Edit Hotel" : "Add Hotel"}</h5>
            <form onSubmit={addHotel}>
              <input
                className="form-control mb-2"
                placeholder="Name"
                value={hotelForm.name}
                onChange={(e) => setHotelForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
              <input
                className="form-control mb-2"
                placeholder="Location"
                value={hotelForm.location}
                onChange={(e) => setHotelForm((p) => ({ ...p, location: e.target.value }))}
                required
              />
              <textarea
                className="form-control mb-2"
                placeholder="Description"
                value={hotelForm.description}
                onChange={(e) => setHotelForm((p) => ({ ...p, description: e.target.value }))}
                required
              />
              <input
                className="form-control mb-2"
                placeholder="Amenities comma-separated"
                value={hotelForm.amenities}
                onChange={(e) => setHotelForm((p) => ({ ...p, amenities: e.target.value }))}
              />
              <input
                className="form-control mb-2"
                placeholder="Images comma-separated URLs"
                value={hotelForm.images}
                onChange={(e) => setHotelForm((p) => ({ ...p, images: e.target.value }))}
              />
              <div className="mb-2">
                <label className="form-label small mb-1">Upload Image (Cloudinary)</label>
                <input
                  type="file"
                  className="form-control"
                  accept="image/*"
                  disabled={uploadingImage}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      uploadHotelImage(file);
                    }
                    e.target.value = "";
                  }}
                />
                <div className="small text-muted mt-1">
                  {uploadingImage ? "Uploading image..." : "Choose an image to upload and auto-fill URL list."}
                </div>
              </div>
              <div className="d-flex gap-2">
                <button className="btn btn-primary">{editingHotelId ? "Update Hotel" : "Add Hotel"}</button>
                {editingHotelId && (
                  <button type="button" className="btn btn-outline-secondary" onClick={resetHotelForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card border-0 shadow-sm p-3">
            <h5>{editingRoomId ? "Edit Room" : "Add Room"}</h5>
            <form onSubmit={addRoom}>
              <select
                className="form-select mb-2"
                value={roomForm.hotelId}
                onChange={(e) => setRoomForm((p) => ({ ...p, hotelId: e.target.value }))}
                required
              >
                <option value="">Select Hotel</option>
                {hotels.map((hotel) => (
                  <option key={hotel._id} value={hotel._id}>
                    {hotel.name}
                  </option>
                ))}
              </select>
              <input
                className="form-control mb-2"
                placeholder="Room Number"
                value={roomForm.roomNumber}
                onChange={(e) => setRoomForm((p) => ({ ...p, roomNumber: e.target.value }))}
                required
              />
              <input
                className="form-control mb-2"
                type="number"
                placeholder="Price"
                value={roomForm.price}
                onChange={(e) => setRoomForm((p) => ({ ...p, price: e.target.value }))}
                required
              />
              <input
                className="form-control mb-2"
                type="number"
                placeholder="Max Guests"
                value={roomForm.maxGuests}
                onChange={(e) => setRoomForm((p) => ({ ...p, maxGuests: e.target.value }))}
                required
              />
              <input
                className="form-control mb-2"
                placeholder="Amenities comma-separated"
                value={roomForm.amenities}
                onChange={(e) => setRoomForm((p) => ({ ...p, amenities: e.target.value }))}
              />
              <div className="d-flex gap-2">
                <button className="btn btn-primary">{editingRoomId ? "Update Room" : "Add Room"}</button>
                {editingRoomId && (
                  <button type="button" className="btn btn-outline-secondary" onClick={resetRoomForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>

      <section className="card border-0 shadow-sm p-3 mb-4">
        <h5>Manage Hotels</h5>
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>Name</th>
                <th>Location</th>
                <th>Rooms</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {hotels.map((hotel) => (
                <tr key={hotel._id}>
                  <td>{hotel.name}</td>
                  <td>{hotel.location}</td>
                  <td>{hotel.roomsCount || 0}</td>
                  <td>
                    <button
                      className="btn btn-sm btn-outline-primary me-2"
                      onClick={() => startEditHotel(hotel)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => deleteHotel(hotel._id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card border-0 shadow-sm p-3 mb-4">
        <h5>Manage Rooms</h5>
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>Hotel</th>
                <th>Room #</th>
                <th>Price</th>
                <th>Guests</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rooms.map((room) => (
                <tr key={room._id}>
                  <td>{room.hotelId?.name || "-"}</td>
                  <td>{room.roomNumber}</td>
                  <td>{formatINR(room.price)}</td>
                  <td>{room.maxGuests}</td>
                  <td>
                    <button className="btn btn-sm btn-outline-primary me-2" onClick={() => startEditRoom(room)}>
                      Edit
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => deleteRoom(room._id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card border-0 shadow-sm p-3">
        <h5>Manage Bookings</h5>
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>User</th>
                <th>Hotel</th>
                <th>Total</th>
                <th>Status</th>
                <th>Update</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking._id}>
                  <td>{booking.userId?.email}</td>
                  <td>{booking.hotelId?.name}</td>
                  <td>{formatINR(booking.totalPrice)}</td>
                  <td>{booking.paymentStatus}</td>
                  <td>
                    <select
                      className="form-select form-select-sm"
                      value={booking.paymentStatus}
                      onChange={(e) => updateBookingStatus(booking._id, e.target.value)}
                    >
                      <option value="pending">pending</option>
                      <option value="paid">paid</option>
                      <option value="failed">failed</option>
                      <option value="refunded">refunded</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                    <button
                      className="btn btn-sm btn-outline-danger mt-2"
                      onClick={() => cancelBooking(booking._id)}
                    >
                      Cancel / Refund
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default AdminDashboardPage;
