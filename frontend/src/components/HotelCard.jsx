import { Link } from "react-router-dom";
import { formatINR } from "../utils/currency";

const HotelCard = ({ hotel }) => {
  const image = hotel.images?.[0] || "https://images.unsplash.com/photo-1566073771259-6a8506099945";

  return (
    <div className="col-md-6 col-lg-4">
      <div className="card h-100 shadow-sm border-0 card-hover">
        <img src={image} className="card-img-top hotel-cover" alt={hotel.name} />
        <div className="card-body d-flex flex-column">
          <h5 className="card-title mb-1">{hotel.name}</h5>
          <p className="text-muted small mb-2">{hotel.location}</p>
          <p className="card-text text-secondary flex-grow-1">{hotel.description}</p>
          <div className="d-flex justify-content-between align-items-center mt-2">
            <span className="badge bg-success-subtle text-success-emphasis">⭐ {hotel.rating}</span>
            <span className="fw-semibold text-primary">
              {hotel.startingPrice ? `${formatINR(hotel.startingPrice)}/night` : "No rooms"}
            </span>
          </div>
          <Link to={`/hotels/${hotel._id}`} className="btn btn-outline-primary mt-3">
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
};

export default HotelCard;
