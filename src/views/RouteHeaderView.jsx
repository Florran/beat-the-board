import { leaveText } from "../utilities";

export function RouteHeaderView(props) {
  function backClickACB() {
    props.onMeetupSelect(props.meetup.id);
  }

  const leave = props.trip && leaveText(props.trip.departure, props.now);
  const pillText = props.started ? "On your way" : leave && leave.label + " " + leave.value.toLowerCase();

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
