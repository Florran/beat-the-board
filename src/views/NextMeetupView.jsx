import { formatDayTime, formatTime } from "../utilities";

export function NextMeetupView(props) {
  return (
    <div className="col">
      <div className="label">Next meetup</div>
      <div className="card col">
        <div>
          <div className="t2">{props.meetup.emoji} {props.meetup.title} @ {props.meetup.place}</div>
          <div className="sub">{formatDayTime(props.meetup.startTime)}</div>
        </div>
        {props.trip && (
          <>
            <div className="between">
              <span>Leave {formatTime(props.trip.departure)} </span>
              <span>Arrive {formatTime(props.trip.arrival)}</span>
            </div>
            <div className="row">{props.trip.lines.map(lineBadgeCB)}</div>
            {props.trip.delay > 0 && <div className="sub">⚠ Delayed {props.trip.delay} min</div>}
          </>
        )}
      </div>
    </div>
  );

  function lineBadgeCB(line, index) {
    return <span key={index} className="pill sm">{line}</span>;
  }
}
