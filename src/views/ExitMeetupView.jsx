// The host cancels the meetup for everyone, the others only leave it themselves
export function ExitMeetupView(props) {
  function askClickACB() {
    props.onAsk();
  }
  function cancelClickACB() {
    props.onCancelMeetup();
  }
  function leaveClickACB() {
    props.onLeave();
  }
  function stayClickACB() {
    props.onStay();
  }

  if (!props.confirming) {
    return <button className="pill showMore" onClick={askClickACB}>{props.isHost ? "Cancel meetup" : "Leave meetup"}</button>;
  }

  if (props.isHost) {
    return (
      <div className="card col">
        <div className="t2">Cancel this meetup?</div>
        <div className="sub">It is called off for everyone and can't be undone. Nobody's rep changes.</div>
        <div className="row">
          <button className="pill sm on" onClick={cancelClickACB}>Yes, cancel it</button>
          <button className="pill sm" onClick={stayClickACB}>Keep it</button>
        </div>
      </div>
    );
  }

  return (
    <div className="card col">
      <div className="t2">Leave this meetup?</div>
      <div className="sub">Your rep doesn't change. You can join again with the code {props.joinCode} until it starts.</div>
      <div className="row">
        <a href="#/" className="pill sm on" onClick={leaveClickACB}>Yes, leave</a>
        <button className="pill sm" onClick={stayClickACB}>Stay</button>
      </div>
    </div>
  );
}
