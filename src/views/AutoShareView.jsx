export function AutoShareView(props) {
  function toggleACB(event) {
    props.onToggle(event.target.checked);
  }

  return (
    <label className="card between">
      <span className="col">
        <span className="t2">Share location automatically</span>
        <span className="sub">Share with people going to a meetup while you view its map. When your next meetup starts, sharing continues in the app until you stop, check in or the meetup ends. Applies to this browser.</span>
        <span className="sub">This is only about your position on the map. Your SL arrival time and delay are always shared with the meetup from 2 hours before the start while the app is open.</span>
      </span>
      <input type="checkbox" role="switch" className="toggle" checked={props.enabled} onChange={toggleACB} />
    </label>
  );
}
