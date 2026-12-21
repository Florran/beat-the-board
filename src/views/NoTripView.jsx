export function NoTripView(props) {
  if (props.arrived) return <div className="sub">You have checked in at {props.place}</div>;
  if (props.needsStart) return <div className="sub">Trips to {props.place} show here once there is a starting location</div>;
  return <div className="sub">SL found no trip to {props.place}</div>;
}
