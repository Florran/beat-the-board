import { formatDayTime, formatTime } from "../utilities";
import { leaveText } from "../utilities";

export function NextMeetupView(props) {
  const leave = leaveText(props.trip.departure, props.now);
  return (
    <div className="col">
      <div className="label">Next meetup</div>
      <div className="hero">
      <div>
        <div className="between">
          <div className="t1">{props.meetup.emoji} {props.meetup.title} @ {props.meetup.place}</div>
          <div className="sub">{formatDayTime(props.meetup.startTime)}</div>
          </div>
          <div className="stack">{props.meetup.attendees.map(avatarCB)}</div>
        </div>
        {props.trip && (
          <div className="panel">
            <div className="between cap">
              <span>{leave.label}</span>
              <span>Arrive</span>
            </div>
            <div className="between">
              <span className="num">{leave.value}</span>
              <span className="num2">{formatTime(props.trip.arrival)}</span>
            </div>
            <div className="row">{props.trip.lines.map(lineBadgeCB)}</div>
            {props.trip.delay > 0 && <div className="sub">⚠ Delayed {props.trip.delay} min</div>}
          </div>
        )}
        <a className="btn light" href="#/meetup">Open meetup →</a>
      </div>
    </div>
  );

  function lineBadgeCB(line, index) {
    return <span key={index} className="pill sm">{line}</span>;
  }

  function avatarCB(name) {
    return <div key={name} className="avatar">{name.slice(0, 2).toUpperCase()}</div>;
  }
}
