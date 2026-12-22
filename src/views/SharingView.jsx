export function SharingView(props) {
  function retryClickACB() {
    props.onRetry();
  }
  function stopClickACB() {
    props.onStop();
  }

  return (
    <div className="card between">
      <div className="col" role="status">
        <span className="t2">{props.failed ? "Location unavailable" : props.locating ? "Finding your location…" : "Sharing your location"}</span>
        {props.otherMeetup && <strong>Sharing with a different meetup</strong>}
        <span className="sub">With everyone going to “{props.title}”</span>
        <span className="sub">{props.mapOnly ? "Only while this map is open. From 2 hours before the meetup it is shared in the whole app" : "Until you stop, check in or the meetup ends"}</span>
        {props.failed && <button className="pill sm showMore" onClick={retryClickACB}>Try again</button>}
      </div>
      <button className="pill sm" onClick={stopClickACB}>Stop</button>
    </div>
  );
}
