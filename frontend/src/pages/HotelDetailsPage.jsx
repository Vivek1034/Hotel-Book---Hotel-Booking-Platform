import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import Loader from "../components/Loader";
import api from "../services/api";
import { formatINR } from "../utils/currency";

const HotelDetailsPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const checkInDate = searchParams.get("checkInDate") || "";
  const checkOutDate = searchParams.get("checkOutDate") || "";

  useEffect(() => {
    const fetchHotelDetails = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/hotels/${id}`, {
          params: { checkInDate, checkOutDate }
        });
        setData(response.data);
        setError("");
      } catch (_e) {
        setError("Could not load hotel details.");
      } finally {
        setLoading(false);
      }
    };

    fetchHotelDetails();
  }, [id, checkInDate, checkOutDate]);

  const availableRooms = useMemo(
    () => data?.rooms?.filter((room) => room.isAvailable) || [],
    [data]
  );

  if (loading) return <Loader text="Loading hotel details..." />;
  if (error) return <div className="container py-4 alert alert-danger">{error}</div>;
  if (!data) return null;

  return (
    <div className="container py-4">
      <div className="row g-4">
        <div className="col-lg-8">
          <h1 className="mb-1">{data.hotel.name}</h1>
          <p className="text-muted">{data.hotel.location}</p>
          <p>{data.hotel.description}</p>

          <h4 className="mt-4">Amenities</h4>
          <div className="d-flex flex-wrap gap-2 mb-4">
            {data.hotel.amenities?.map((item) => (
              <span key={item} className="badge text-bg-light border">
                {item}
              </span>
            ))}
          </div>

          <h4>Rooms</h4>
          <div className="row g-3">
            {data.rooms.map((room) => (
              <div key={room._id} className="col-md-6">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body d-flex flex-column">
                    <h5 className="card-title">Room {room.roomNumber}</h5>
                    <p className="mb-1">Max Guests: {room.maxGuests}</p>
                    <p className="fw-semibold text-primary">{formatINR(room.price)}/night</p>
                    <div className="mt-auto d-flex justify-content-between align-items-center">
                      <span
                        className={`badge ${
                          room.isAvailable ? "bg-success-subtle text-success-emphasis" : "bg-danger-subtle text-danger-emphasis"
                        }`}
                      >
                        {room.isAvailable ? "Available" : "Not Available"}
                      </span>
                      {room.isAvailable && (
                        <Link
                          className="btn btn-sm btn-primary"
                          to={`/booking/${room._id}?checkInDate=${checkInDate}&checkOutDate=${checkOutDate}`}
                        >
                          Book Now
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h5 className="mb-3">Availability Summary</h5>
              <p className="mb-1">Total Rooms: {data.rooms.length}</p>
              <p className="mb-0">Available Rooms: {availableRooms.length}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HotelDetailsPage;
