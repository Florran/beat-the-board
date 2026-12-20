import { MeetupRulesView } from "./MeetupRulesView";
import { MeetupIconView } from "./MeetupIconView";
import { formatDayTime, formatTime, leaveText } from "../utilities";

export function MeetupPlannedView(props) {


  return (
    <div className="col meetupHeader">
      <a href="#/" className="sub backLink">← Home</a>
      <div className="between">
        <div className="t1">{props.meetup.title} @ {props.meetup.place}</div>
        <span className="pill">{formatDayTime(props.meetup.startTime)}</span>
      </div>

      <div className="card row">
        <MeetupIconView icon={props.meetup.icon} />
        <div>
          <div className="t2">{props.meetup.place}</div>
          <div className="sub">hosted by {props.meetup.names[props.meetup.host]}</div>
          <MeetupRulesView meetup={props.meetup} />
          <div className="sub">Join code {props.meetup.id}</div>
        </div>
      </div>

      {props.trip && (
        <div className="hero">
          <div className="t1">Your trip</div>
          <div className="panel">
            <div className="between cap">
              <span>{leaveText(props.trip.departure, props.now).label}</span>
              <span>Arrive</span>
            </div>
            <div className="between">
              <span className="num">{leaveText(props.trip.departure, props.now).value}</span>
              <span className="num2">{formatTime(props.trip.arrival)}</span>
            </div>
          </div>
          <a className="btn light routeLink" href="#/route">See route →</a>
        </div>
      )}
    </div>
  );
}
