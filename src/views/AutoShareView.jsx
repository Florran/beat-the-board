export function AutoShareView(props) {
  function toggleACB(event) {
    props.onToggle(event.target.checked);
  }

  return (
    <label className="card between">
      <span className="col">
        <span className="t2">Share location automatically</span>
        <span className="sub">Share with people going to your next meetup from 2 hours before it, in the whole app until you stop, check in or the meetup ends. Earlier than that, only while you view its map. Applies to this browser.</span>
        <span className="sub">This is only about your position on the map. Your SL arrival time and delay are always shared with your next meetup while the app is open.</span>
      </span>
      <input type="checkbox" role="switch" className="toggle" checked={props.enabled} onChange={toggleACB} />
    </label>
  );
}
