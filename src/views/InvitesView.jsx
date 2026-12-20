import { formatDayTime, goingPeople } from "../utilities";
import { MeetupIconView } from "./MeetupIconView";

export function InvitesView(props) {
  return (
    <div className="col">
      <div className="label">Invites ({props.invites.length})</div>
      {props.invites.map(inviteCardCB)}
    </div>
  );

  function inviteCardCB(i) {
    function joinACB() { props.onAnswer(i.id, "join") }
    function maybeACB() { props.onAnswer(i.id, "maybe") }
    function cantACB() { props.onAnswer(i.id, "cant") }

    return (
      <div key={i.id} className="card col invite">
        <div className="row">
          <div className="avatar">{i.names[i.host].slice(0, 2).toUpperCase()}</div>
          <div>
            <div className="sub">{i.names[i.host]} invited you</div>
            <div className="t2"><MeetupIconView icon={i.icon} /> {i.title} @ {i.place}</div>
            <div className="sub">{formatDayTime(i.startTime)} · {goingPeople(i).length} going</div>
          </div>
        </div>
        <div className="row">
          <button className="pill sm on" onClick={joinACB}>Join</button>
          <button className="pill sm" onClick={maybeACB}>Maybe</button>
          <button className="pill sm" onClick={cantACB}>Can't</button>
        </div>
      </div>
    )
  }
}
