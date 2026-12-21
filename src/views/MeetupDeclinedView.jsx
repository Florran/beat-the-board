import { AttendeeView } from "./AttendeeView";

export function MeetupDeclinedView(props) {
  function declinedRowCB(person) {
    function inviteAgainACB() {
      props.onInviteAgain(person.uid);
    }
    return (
      <div key={person.uid} className="between">
        <AttendeeView name={person.username} />
        <button className="pill sm" onClick={inviteAgainACB}>Invite again</button>
      </div>
    );
  }

  return (
    <div className="col">
      <div className="label">Can't go ({props.people.length})</div>
      <div className="card col">
        {props.people.map(declinedRowCB)}
      </div>
    </div>
  );
}
