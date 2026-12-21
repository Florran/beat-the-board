export function SharingView(props) {
  return (
    <div className="card between">
      <div className="col" role="status">
        <span className="t2">{props.failed ? "Location unavailable" : props.locating ? "Finding your location…" : "Sharing your location"}</span>
        {props.otherMeetup && <strong>Sharing with a different meetup</strong>}
        <span className="sub">{props.title} · {props.mapOnly ? "Before the start, your location is shared only while this map is open" : "Until you stop, check in or the meetup ends"}</span>
        {props.failed && <button className="pill sm" onClick={props.onRetry}>Try again</button>}
      </div>
      <button className="pill sm" onClick={props.onStop}>Stop</button>
    </div>
  );
}
