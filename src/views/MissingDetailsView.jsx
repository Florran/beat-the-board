// A popup with what is left to fill in. The form that has the button opens it through dialogRef
export function MissingDetailsView(props) {
  function detailCB(detail) {
    return <li key={detail}>{detail}</li>;
  }

  return (
    <dialog className="missingDetails" ref={props.dialogRef} aria-labelledby="missingTitle">
      {/* a form with this method closes the popup it is in */}
      <form method="dialog">
        <div id="missingTitle" className="t2">Almost there! Just add this first:</div>
        <ul>{props.details.map(detailCB)}</ul>
        <button className="btn">Got it</button>
      </form>
    </dialog>
  );
}
