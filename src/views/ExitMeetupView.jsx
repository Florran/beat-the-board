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
  // the clicked button disappears, so the keyboard focus moves to the section instead of being lost
  function stayClickACB(evt) {
    evt.currentTarget.closest("section").focus();
    props.onStay();
  }

  function renderCancelQuestion() {
    return (
      <div className="card col" role="group" aria-label="Cancel this meetup?">
        <div className="t2">Cancel this meetup?</div>
        <div className="sub">It is called off for everyone and can't be undone. Nobody's rep changes.</div>
        <div className="row">
          <button className="pill sm on" onClick={cancelClickACB}>Yes, cancel it</button>
          <button className="pill sm" autoFocus onClick={stayClickACB}>Keep it</button>
        </div>
      </div>
    );
  }

  function renderLeaveQuestion() {
    return (
      <div className="card col" role="group" aria-label="Leave this meetup?">
        <div className="t2">Leave this meetup?</div>
        <div className="sub">Your rep doesn't change. You can join again with the code {props.joinCode} until it starts.</div>
        <div className="row">
          <a href="#/" className="pill sm on" onClick={leaveClickACB}>Yes, leave</a>
          <button className="pill sm" autoFocus onClick={stayClickACB}>Stay</button>
        </div>
      </div>
    );
  }

  const name = props.isHost ? "Cancel meetup" : "Leave meetup";
  const question = props.isHost ? renderCancelQuestion : renderLeaveQuestion;

  return (
    <section className="col" aria-label={name} tabIndex={-1}>
      {props.confirming ? question() : <button className="pill showMore cancelButton" onClick={askClickACB}>{name}</button>}
    </section>
  );
}
