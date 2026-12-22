export function NoTripView(props) {
  function undoClickACB() {
    props.onUndoCheckIn();
  }

  if (props.arrived) {
    return (
      <div className="between">
        <span className="sub">You have checked in at {props.place}</span>
        {props.canUndoCheckIn && <button className="pill sm cancelButton" onClick={undoClickACB}>I'm not here yet</button>}
      </div>
    );
  }
  if (props.noPosition) return <div className="sub">This meetup has no position on the map, so there is no route to it</div>;
  if (props.needsStart) return <div className="sub">Trips to {props.place} show here once there is a starting location</div>;
  return <div className="sub">SL found no route to {props.place} from this starting point. Try another stop or address.</div>;
}
