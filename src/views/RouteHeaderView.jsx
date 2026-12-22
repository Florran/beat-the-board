import { leaveText } from "../utilities";

export function RouteHeaderView(props) {
  function backClickACB() {
    props.onMeetupSelect(props.meetup.id);
  }

  const leave = props.trip && leaveText(props.trip.departure, props.now);
  let pillText = leave && leave.label + " " + leave.value.toLowerCase();
  if (props.started) pillText = props.progress?.matched ? "Near route" : "Planned route";
  if (props.progress?.manual) pillText = "Manual progress";
  if (props.progress?.offRoute) pillText = "Off route";

  return (
    <div className="between routeHeader">
      <div>
        <a href="#/meetup" className="sub backLink" onClick={backClickACB}>← {props.meetup.title} @ {props.meetup.place}</a>
        <div className="t1">Your route</div>
      </div>
      {pillText && <span className="pill">{pillText}</span>}
    </div>
  );
}
