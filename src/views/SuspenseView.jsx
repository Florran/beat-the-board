// Shows a loading animation while a promise is pending, or an error if it failed
export function SuspenseView(props) {
  if (!props.promise) return <span className="sub">no data</span>;
  if (props.error) return <span className="sub">{props.error.toString()}</span>;

  return (
    <div className="loader">
      <span className="dot"></span>
      <span className="dot"></span>
      <span className="dot"></span>
      <span className="dot"></span>
      <span className="dot"></span>
    </div>
  );
}
