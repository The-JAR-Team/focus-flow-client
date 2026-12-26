function Spinner({ message }) {
  return (
    <div className="loading" role="status">
      <div className="spinner" />
      {message && <p>{message}</p>}
    </div>
  );
}

export default Spinner;
