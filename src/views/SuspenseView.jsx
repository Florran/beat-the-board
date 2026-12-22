// Shows a loading animation while a promise is pending, or an error if it failed
export function SuspenseView(props) {
  if (props.error) return <p className="sub error" role="alert">{props.error.message}</p>;

  if (!props.promise) return null;

  return (
    <div className="loader" role="status" aria-label="Loading">
      <span className="dot"></span>
      <span className="dot"></span>
      <span className="dot"></span>
      <span className="dot"></span>
      <span className="dot"></span>
    </div>
  );
}
