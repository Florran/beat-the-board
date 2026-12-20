import { AttendeeView } from "./AttendeeView";
import { ErrorsView } from "./ErrorsView";
import { formatRepChange, formatTime } from "../utilities";

export function MeetupResultsView(props) {
  function attendeeRowCB(person) {
    function lateClickACB() {
      props.onReportLate(person.uid);
    }

    const showReport = !props.meetup.liveEnabled && person.uid !== props.me;
    return (
      <li key={person.uid} className="resultRow">
        {props.meetup.liveEnabled && <span className="rank t2">{person.place ?? "–"}</span>}
        <AttendeeView name={person.username} isMe={person.uid === props.me} isHost={person.uid === props.meetup.host}>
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
        </AttendeeView>
        {showReport && (props.reported.includes(person.uid)
          ? <span className="sub">Reported</span>
          : <button className="pill sm" onClick={lateClickACB}>Late</button>)}
        {props.meetup.repOn !== false && <span className="pill sm repPill">{formatRepChange(person.rep)}</span>}
      </li>
    );
  }

  return (
    <section className="card col" aria-label="Results">
      <div className="t1">Results</div>
      <ErrorsView errors={props.errors} />
      <ol className="col resultList" aria-label={props.meetup.liveEnabled ? "Arrival order" : "Participants"}>
        {props.results.map(attendeeRowCB)}
      </ol>
    </section>
  );
}

function timingText(difference) {
  if (difference === 0) return "Right on time";
  const minutes = Math.floor(Math.abs(difference) / 60000);
  const duration = minutes === 0 ? "<1 min" : minutes + " min";
  return duration + (difference < 0 ? " early" : " after start");
}
