export function MissingDetailsView(props) {
  function openDialogACB(dialog) {
    if (dialog && !dialog.open) dialog.showModal();
  }
  function closeACB() {
    props.onClose();
  }
  function detailCB(detail) {
    return <li key={detail}>{detail}</li>;
  }

  return (
    <dialog className="missingDetails" ref={openDialogACB} aria-labelledby="missingTitle" onClose={closeACB}>
      <form method="dialog">
        <div id="missingTitle" className="t2">Almost there! Just add this first:</div>
        <ul>{props.details.map(detailCB)}</ul>
        <button className="btn">Got it</button>
      </form>
    </dialog>
  );
}
