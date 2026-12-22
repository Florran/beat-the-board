export function MissedTripView(props) {
  function findClickACB() {
    props.onFindNewTrip();
  }

  return (
    <div className="card between">
      <span className="sub">This trip has left. Missed it?</span>
      <button className="pill sm" onClick={findClickACB}>Find a new trip</button>
    </div>
  );
}
