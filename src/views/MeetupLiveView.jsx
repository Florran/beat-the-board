import { AttendeeView } from "./AttendeeView";
import { ErrorsView } from "./ErrorsView";
import { formatTime } from "../utilities";

export function MeetupLiveView(props) {
  function checkInClickACB() {
    props.onCheckIn();
  }
  function finishClickACB() {
    props.onFinish();
  }

  function personRowCB(person) {
    const progress = person.progress;
    return (
      <div className="between" key={person.uid}>
        <AttendeeView name={person.name} isMe={person.uid === props.me} isHost={person.uid === props.host}>
          <div className="sub">{person.status}</div>
        </AttendeeView>
        {progress && (
          <div className="sub">
            {progress.arrivedAt ? "Checked in " : "ETA "}{formatTime(progress.arrivedAt || progress.eta)}
            <div>Updated {formatTime(progress.updatedAt)}</div>
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="card col" aria-label="Live meetup">
      <div className="t1">{props.phase === "live" ? "Live meetup" : "Getting ready"}</div>
      <p className="sub">ETAs are shared with this meetup. Updates refresh while the person sharing has the app open.</p>
      {props.people.map(personRowCB)}
      {props.canCheckIn && <button className="btn" onClick={checkInClickACB}>I'm here</button>}
      {!props.canCheckIn && props.waitingToCheckIn && <p className="sub">Check-in opens 30 minutes before the start.</p>}
      {props.canFinish && <button className="btn" onClick={finishClickACB}>Finish meetup · show results</button>}
      {!props.canFinish && props.waitingToFinish && <p className="sub">You can finish when everyone is here or the grace period is over.</p>}
      <ErrorsView errors={props.errors} />
    </section>
  );
}
