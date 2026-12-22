export function SharingStoppedView(props) {
  function shareClickACB() {
    props.onShareAgain();
  }

  return (
    <div className="card between">
      <div className="col" role="status">
        <span className="t2">You stopped sharing your location</span>
        <span className="sub">With everyone going to “{props.title}”{props.removing && " · Removing your last shared position…"}</span>
      </div>
      <button className="pill sm" onClick={shareClickACB}>Share again</button>
    </div>
  );
}
