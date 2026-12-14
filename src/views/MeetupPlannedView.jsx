import { MeetupIconView } from "./MeetupIconView";
import { formatDayTime, formatTime, leaveText } from "../utilities";

export function MeetupPlannedView(props) {
  function attendeeRowCB(name) {
    return (
      <div key={name} className="between">
        <div className="row">
          <div className={name === props.me ? "avatar me" : "avatar"}>{name.slice(0, 2).toUpperCase()}</div>
          <div className="t2">
            {name === props.me ? "You" : name}
            {name === props.meetup.host && <span className="sub"> host</span>}
          </div>
        </div>
        <span className="pill sm">going</span>
      </div>
    );
  }

  return (
    <div className="col">
      <a href="#/" className="sub">← Home</a>
      <div className="between">
        <div className="t1">{props.meetup.title} @ {props.meetup.place}</div>
        <span className="pill">{formatDayTime(props.meetup.startTime)}</span>
      </div>

      <div className="card row">
        <MeetupIconView icon={props.meetup.icon} />
        <div>
          <div className="t2">{props.meetup.place}</div>
          <div className="sub">hosted by {props.meetup.host}</div>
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
        </div>
      )}

      <div className="label">Going ({props.meetup.attendees.length})</div>
      <div className="card col">
        {props.meetup.attendees.map(attendeeRowCB)}
      </div>
    </div>
  );
}
