// Asks before the meetup ends for everyone
export function FinishMeetupView(props) {
  function openDialogACB(dialog) {
    if (dialog && !dialog.open) dialog.showModal();
  }
  function closeACB() {
    props.onClose();
  }
  function finishClickACB() {
    props.onFinish();
  }
  function personCB(person) {
    return <li key={person.uid}>{person.isMe ? "You" : person.name}{person.time && " · " + person.time}</li>;
  }

  return (
    <dialog className="missingDetails" ref={openDialogACB} aria-labelledby="finishTitle" onClose={closeACB}>
      <form method="dialog">
        <div id="finishTitle" className="t2">{props.missing.length > 0 ? "Finish without everyone?" : "Finish the meetup?"}</div>
        {props.missing.length > 0 && (
          <div>
            <p>Not checked in yet:</p>
            <ul>{props.missing.map(personCB)}</ul>
          </div>
        )}
        <p className="sub">
          {props.missing.length > 0 && "They can't check in after this" + (props.repOn ? " and can get −1 rep. " : ". ")}
          You can't undo this.
        </p>
        <button className="btn cancelButton">Not yet</button>
        <button type="button" className="btn" disabled={!props.canFinish} onClick={finishClickACB}>Finish meetup</button>
      </form>
    </dialog>
  );
}
