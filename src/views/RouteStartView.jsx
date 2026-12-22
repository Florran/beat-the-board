import { useRef, useState } from "react";
import { PlaceSearchView } from "./PlaceSearchView";

// Where the route starts, with a search to start somewhere else
export function RouteStartView(props) {
  const changeButton = useRef(null);
  const [remember, setRemember] = useState(false);

  function rememberACB(event) {
    setRemember(event.target.checked);
  }
  function toggleClickACB() {
    setRemember(false);
    props.onEditToggle(!props.editing);
  }
  // the search disappears after a choice, so the focus moves to the button that opened it
  function selectACB(start) {
    changeButton.current.focus();
    props.onSelect(start, !!start && remember);
  }
  function locationClickACB() {
    selectACB("gps");
  }
  function homeClickACB() {
    selectACB("home");
  }
  function resetClickACB() {
    selectACB(null);
  }

  return (
    <div className="col">
      <div className="card between">
        <div>
          <div className="sub">{props.chosen ? "Start for this meetup" : "Starts from"}</div>
          <div className="t2">{props.name || "No starting location"}</div>
        </div>
        <button ref={changeButton} className="pill" aria-label={props.editing ? "Close starting location" : "Change starting location"} aria-expanded={props.editing} onClick={toggleClickACB}>
          {props.editing ? "Close" : "Change"}
        </button>
      </div>
      {props.locating && <div role="status" className="sub">Finding your location...</div>}
      {props.failed && (
        <div className="between">
          <span role="status" className="sub">Location unavailable. Try again or change your start.</span>
          <button className="pill" onClick={props.onRetry}>Try again</button>
        </div>
      )}
      {props.editing && (
        <div className="col">
          <label className="row sub">
            <input type="checkbox" checked={remember} onChange={rememberACB} />
            Use for future meetups
          </label>
          <button className="pill" onClick={locationClickACB}>My location</button>
          {props.home && <button className="pill" onClick={homeClickACB}>Home ({props.home})</button>}
          <PlaceSearchView label="New starting location" placeholder="Search for a stop or an address" text={props.text} search={props.search} onTextChange={props.onTextChange} onSelect={selectACB} />
          {props.chosen && !remember && <button className="pill" onClick={resetClickACB}>Use usual start</button>}
        </div>
      )}
    </div>
  );
}
