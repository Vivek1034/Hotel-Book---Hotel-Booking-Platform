import { useEffect, useState } from "react";

import Loader from "../components/Loader";
import useAuth from "../hooks/useAuth";
import api from "../services/api";
import { formatINR } from "../utils/currency";

const UserDashboardPage = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/bookings/user/${user.id}`);
      setBookings(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchBookings();
    }
  }, [user]);

  const cancelBooking = async (bookingId) => {
    try {
      setMessage("");
      await api.post(`/bookings/${bookingId}/cancel`);
      await fetchBookings();
      setMessage("Booking cancellation completed.");
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not cancel booking.");
    }
  };

  return (
    <div className="container py-4">
      <h1 className="h3 mb-3">My Bookings</h1>
      {message && <div className="alert alert-info">{message}</div>}
      {loading && <Loader text="Loading your bookings..." />}

      {!loading && bookings.length === 0 && (
        <div className="alert alert-info">You have no bookings yet.</div>
      )}

      <div className="row g-3">
        {bookings.map((booking) => (
          <div key={booking._id} className="col-md-6">
            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <h5 className="card-title mb-1">{booking.hotelId?.name}</h5>
                <p className="text-muted small mb-2">{booking.hotelId?.location}</p>
                <p className="mb-1">Check-In: {new Date(booking.checkInDate).toLocaleDateString()}</p>
                <p className="mb-1">Check-Out: {new Date(booking.checkOutDate).toLocaleDateString()}</p>
                <p className="mb-1">Total: {formatINR(booking.totalPrice)}</p>
                <span
                  className={`badge ${
                    booking.paymentStatus === "paid"
                      ? "bg-success"
                      : booking.paymentStatus === "pending"
                        ? "bg-warning text-dark"
                        : booking.paymentStatus === "refunded" || booking.paymentStatus === "cancelled"
                          ? "bg-secondary"
                          : "bg-danger"
                  }`}
                >
                  {booking.paymentStatus}
                </span>

                {(booking.paymentStatus === "pending" || booking.paymentStatus === "paid") && (
                  <button
                    className="btn btn-sm btn-outline-danger mt-3"
                    onClick={() => cancelBooking(booking._id)}
                  >
                    {booking.paymentStatus === "paid" ? "Cancel & Refund" : "Cancel Booking"}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UserDashboardPage;
