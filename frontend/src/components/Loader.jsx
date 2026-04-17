const Loader = ({ text = "Loading..." }) => (
  <div className="d-flex flex-column align-items-center justify-content-center py-5">
    <div className="spinner-border text-primary" role="status" aria-hidden="true" />
    <p className="mt-3 mb-0 text-muted">{text}</p>
  </div>
);

export default Loader;
