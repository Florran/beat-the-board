import { formatTime, leaveText } from "../utilities";

export function MeetupTripView(props) {
  const leave = props.progress?.offRoute
    ? { label: "Location", value: "Off route" }
    : leaveText(props.trip.departure, props.now);

  return (
    <section className="hero" aria-label="Your trip">
      <div className="t1">Your trip</div>
      <div className="panel">
        <div className="between cap">
          <span>{leave.label}</span>
          <span>{props.progress?.offRoute ? "SL arrival" : "Arrive"}</span>
        </div>
        <div className="between">
          <span className="num">{leave.value}</span>
          <span className="num2">{formatTime(props.trip.arrival)}</span>
        </div>
      </div>
      {props.hasRoute && <a className="btn light routeLink" href="#/route">See route →</a>}
    </section>
  );
}
