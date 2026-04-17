import { useEffect, useMemo, useState } from "react";

import HotelCard from "../components/HotelCard";
import Loader from "../components/Loader";
import api from "../services/api";

const HomePage = () => {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    location: "",
    minPrice: "",
    maxPrice: "",
    checkInDate: "",
    checkOutDate: ""
  });

  const fetchHotels = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/hotels", { params: filters });
      setHotels(data);
      setError("");
    } catch (_e) {
      setError("Could not load hotels. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHotels();
  }, []);

  const featuredHotels = useMemo(() => hotels.slice(0, 6), [hotels]);

  return (
    <div className="container py-4">
      <section className="hero-section p-4 p-md-5 rounded-4 mb-4 text-white">
        <h1 className="display-5 fw-bold">Find your next stay with confidence</h1>
        <p className="lead mb-0">Search by location, price, and availability in seconds.</p>
      </section>

      <section className="card border-0 shadow-sm p-3 mb-4">
        <div className="row g-3 align-items-end">
          <div className="col-md-3">
            <label className="form-label">Location</label>
            <input
              className="form-control"
              placeholder="City or area"
              value={filters.location}
              onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value }))}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label">Min Price</label>
            <input
              type="number"
              className="form-control"
              value={filters.minPrice}
              onChange={(e) => setFilters((prev) => ({ ...prev, minPrice: e.target.value }))}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label">Max Price</label>
            <input
              type="number"
              className="form-control"
              value={filters.maxPrice}
              onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label">Check In</label>
            <input
              type="date"
              className="form-control"
              value={filters.checkInDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, checkInDate: e.target.value }))}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label">Check Out</label>
            <input
              type="date"
              className="form-control"
              value={filters.checkOutDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, checkOutDate: e.target.value }))}
            />
          </div>
          <div className="col-md-1 d-grid">
            <button className="btn btn-primary" onClick={fetchHotels}>
              Search
            </button>
          </div>
        </div>
      </section>

      <section>
        <h2 className="h4 mb-3">Featured Hotels</h2>
        {loading && <Loader text="Loading hotels..." />}
        {error && <div className="alert alert-danger">{error}</div>}
        {!loading && !error && featuredHotels.length === 0 && (
          <div className="alert alert-warning">No hotels found for your filter.</div>
        )}
        <div className="row g-4">
          {featuredHotels.map((hotel) => (
            <HotelCard key={hotel._id} hotel={hotel} />
          ))}
        </div>
      </section>
    </div>
  );
};

export default HomePage;
