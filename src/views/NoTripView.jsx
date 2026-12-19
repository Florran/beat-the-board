export function NoTripView(props) {
  if (props.arrived) return <div className="sub">You have checked in at {props.place}</div>;
  return <div className="sub">SL found no trip to {props.place}</div>;
}
