import { AttendeeView } from "./AttendeeView";
import { ErrorsView } from "./ErrorsView";
import { formatTime } from "../utilities";

export function MeetupResultsView(props) {
  function attendeeRowCB(person) {
    function lateClickACB() {
      props.onReportLate(person.uid);
    }

    return (
      <div key={person.uid} className="between resultRow">
        <AttendeeView name={person.username} isMe={person.uid === props.me} isHost={person.uid === props.meetup.host}>
          {props.meetup.liveEnabled && (
            <div className="sub">{person.arrivedAt ? "Checked in " + formatTime(person.arrivedAt) : "Didn't check in"}</div>
          )}
        </AttendeeView>
        <div className="row">
          {!props.meetup.liveEnabled && person.uid !== props.me && (props.reported.includes(person.uid)
            ? <span className="sub">Reported</span>
            : <button className="pill sm" onClick={lateClickACB}>Late</button>)}
          {props.meetup.repOn !== false && <span className="pill sm repPill">{person.rep}</span>}
        </div>
      </div>
    );
  }

  return (
    <section className="card col" aria-label="Results">
      <div className="t1">Results</div>
      <ErrorsView errors={props.errors} />
      {props.people.map(attendeeRowCB)}
    </section>
  );
}
