export function NoTripView(props) {
  if (props.arrived) return <div className="sub">You have checked in at {props.place}</div>;
  if (props.noPosition) return <div className="sub">This meetup has no position on the map, so there is no route to it</div>;
  if (props.needsStart) return <div className="sub">Trips to {props.place} show here once there is a starting location</div>;
  return <div className="sub">SL found no route to {props.place} from this starting point. Try another stop or address.</div>;
}
