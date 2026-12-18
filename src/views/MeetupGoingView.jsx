
import { goingPeople, formatTime } from "../utilities";

export function MeetupGoingView(props) {
  function attendeeRowCB(person) {
    function isPersonCB(entry) {
      return entry.uid === person.uid;
    }
    const live = (props.live || []).find(isPersonCB);

    return (
      <div key={person.uid} className="between">
        <div className="row">
          <div className={person.uid === props.me ? "avatar me" : "avatar"}>{person.username.slice(0, 2).toUpperCase()}</div>
          <div className="t2">
            {person.uid === props.me ? "You" : person.username}
            {person.uid === props.meetup.host && <span className="sub"> host</span>}
          </div>
        </div>
        {live
          ? <span className="col liveStatus">
            <span className={live.late > 0 ? "pill sm late" : "pill sm"}>{liveText(live.late)}</span>
            {live.eta && <span className="sub">arrives {formatTime(live.eta)}</span>}
          </span>
          : <span className="pill sm">going</span>}
      </div>
    );
  }

  function liveText(late) {
    if (late === null) return "on the way";
    return late > 0 ? late + " min late" : "on time";
  }

  const going = goingPeople(props.meetup);

  return (
    <div className="col">
      <div className="label">Going ({going.length})</div>
      <div className="card col">
        {going.map(attendeeRowCB)}
      </div>
    </div>
  );
}
