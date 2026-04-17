import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import api from "../services/api";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "");

const CheckoutForm = ({ clientSecret, bookingId }) => {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    const result = await stripe.confirmPayment({
      elements,
      redirect: "if_required"
    });

    if (result.error) {
      setMessage(result.error.message || "Payment failed");
      setSubmitting(false);
      return;
    }

    await api.post(`/bookings/${bookingId}/confirm-payment`);
    navigate("/dashboard");
  };

  return (
    <form onSubmit={handleSubmit} className="card border-0 shadow-sm p-3 p-md-4">
      <h5 className="mb-3">Secure Checkout</h5>
      <PaymentElement />
      {message && <div className="alert alert-danger mt-3">{message}</div>}
      <button className="btn btn-primary mt-3" disabled={submitting || !stripe || !elements}>
        {submitting ? "Processing..." : "Pay now"}
      </button>
      <p className="small text-muted mt-2 mb-0">This uses Stripe test mode.</p>
    </form>
  );
};

const BookingPage = () => {
  const { roomId } = useParams();
  const [params] = useSearchParams();
  const defaultCheckIn = params.get("checkInDate") || "";
  const defaultCheckOut = params.get("checkOutDate") || "";

  const [checkInDate, setCheckInDate] = useState(defaultCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(defaultCheckOut);
  const [clientSecret, setClientSecret] = useState("");
  const [bookingId, setBookingId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const options = useMemo(() => ({ clientSecret }), [clientSecret]);

  const handleStartBooking = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data } = await api.post("/bookings", {
        roomId,
        checkInDate,
        checkOutDate
      });

      setClientSecret(data.clientSecret);
      setBookingId(data.booking._id);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create booking");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-lg-7">
          <h1 className="h3 mb-3">Book Your Room</h1>

          {!clientSecret && (
            <form onSubmit={handleStartBooking} className="card border-0 shadow-sm p-3 p-md-4">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Check-In Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={checkInDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Check-Out Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={checkOutDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              {error && <div className="alert alert-danger mt-3">{error}</div>}

              <button className="btn btn-primary mt-3" disabled={loading}>
                {loading ? "Preparing checkout..." : "Continue to Payment"}
              </button>
            </form>
          )}

          {clientSecret && (
            <Elements stripe={stripePromise} options={options}>
              <CheckoutForm clientSecret={clientSecret} bookingId={bookingId} />
            </Elements>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingPage;
