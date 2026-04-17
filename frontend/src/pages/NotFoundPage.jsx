import { Link } from "react-router-dom";

const NotFoundPage = () => (
  <div className="container py-5 text-center">
    <h1 className="display-5">404</h1>
    <p className="text-muted">The page you requested could not be found.</p>
    <Link to="/" className="btn btn-primary">
      Go Home
    </Link>
  </div>
);

export default NotFoundPage;
