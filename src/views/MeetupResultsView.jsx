import { MeetupRulesView } from "./MeetupRulesView";
import { MeetupIconView } from "./MeetupIconView";
import { ErrorsView } from "./ErrorsView";
import { formatDayTime, formatTime } from "../utilities";

export function MeetupResultsView(props) {
  function attendeeRowCB(person) {
    function lateClickACB() {
      props.onReportLate(person.uid);
    }

    const sign = person.rep > 0 ? "+" : "";
    const showReport = !props.meetup.liveEnabled && person.uid !== props.me;
    return (
      <li key={person.uid} className="resultRow">
        {props.meetup.liveEnabled && <span className="rank t2">{person.place ?? "–"}</span>}
        <div className="resultPerson">
          <div className="t2">{person.username}{person.uid === props.me && <span className="sub"> (you)</span>}</div>
          {props.meetup.liveEnabled && (
            <div className="sub">
              {person.arrivedAt
                ? formatTime(person.arrivedAt) + " · " + timingText(person.arrivedAt - props.meetup.startTime)
                : "Didn't check in"}
              {person.withinGrace && " · Within grace period"}
              {person.endedEarly && " · Meetup ended before deadline"}
            </div>
          )}
          {person.slExcused && <div className="sub">Excused by SL delay</div>}
        </div>
        {showReport && (props.reported.includes(person.uid)
          ? <span className="sub">Reported</span>
          : <button className="pill sm" onClick={lateClickACB}>Late</button>)}
        <span className="pill sm repPill">{sign}{person.rep} rep</span>
      </li>
    );
  }

  return (
    <div className="col">
      <a href="#/" className="sub">← Home</a>
      <div className="t2"><MeetupIconView icon={props.meetup.icon} /> {props.meetup.title} @ {props.meetup.place}</div>
      <div className="sub">Start · {formatDayTime(props.meetup.startTime)}</div>
      <div className="label">Results</div>
      <MeetupRulesView meetup={props.meetup} />
      <ErrorsView errors={props.errors} />
      <ol className="card resultList" aria-label={props.meetup.liveEnabled ? "Arrival order" : "Participants"}>
        {props.results.map(attendeeRowCB)}
      </ol>
    </div>
  );
}

function timingText(difference) {
  if (difference === 0) return "Right on time";
  const minutes = Math.floor(Math.abs(difference) / 60000);
  const duration = minutes === 0 ? "<1 min" : minutes + " min";
  return duration + (difference < 0 ? " early" : " after start");
}
