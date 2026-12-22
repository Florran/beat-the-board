export function SharingChangedView(props) {
  function turnOnClickACB() {
    props.onChoose(true);
  }
  function keepOffClickACB() {
    props.onChoose(false);
  }

  return (
    <div className="card col">
      <span className="t2">Location sharing has changed</span>
      <span className="sub">It now starts 2 hours before your next meetup and continues in the whole app, not only on the map. It is off until you turn it on again.</span>
      <div className="row">
        <button className="pill sm on" onClick={turnOnClickACB}>Turn on</button>
        <button className="pill sm" onClick={keepOffClickACB}>Keep off</button>
      </div>
    </div>
  );
}
