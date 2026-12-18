import { formatTime } from "../utilities";

export function MeetupLiveView(props) {
  return <section className="card col" aria-label="Live meetup">
    <div className="t1">{props.phase === "live" ? "Live meetup" : "Getting ready"}</div>
    <p className="sub">ETAs are shared with this meetup. Updates refresh while the person sharing has the app open.</p>
    {props.people.map(person => <div className="between" key={person.uid}>
      <div><strong>{person.name}</strong><div>{person.status}</div></div>
      {person.progress && <div className="sub">
        {person.progress.arrivedAt ? "Checked in " : "ETA "}{formatTime(person.progress.arrivedAt || person.progress.eta)}
        <div>Updated {formatTime(person.progress.updatedAt)}</div>
      </div>}
    </div>)}
    {props.canCheckIn && <button className="btn" onClick={props.onCheckIn}>I'm here</button>}
    {props.canFinish && <button className="btn" onClick={props.onFinish}>Finish meetup · show results</button>}
    {props.error && <p role="alert">{props.error}</p>}
  </section>;
}
