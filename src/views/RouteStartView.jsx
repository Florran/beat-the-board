import { useRef } from "react";
import { PlaceSearchView } from "./PlaceSearchView";

// Where the route starts, with a search to start somewhere else
export function RouteStartView(props) {
  const changeButton = useRef(null);

  function toggleClickACB() {
    props.onEditToggle(!props.editing);
  }
  // the search disappears after a choice, so the focus moves to the button that opened it
  function selectACB(place) {
    changeButton.current.focus();
    props.onSelect(place);
  }
  function resetClickACB() {
    changeButton.current.focus();
    props.onReset();
  }

  return (
    <div className="col">
      <div className="card between">
        <div>
          <div className="sub">{props.chosen ? "Starts from, only for this meetup" : "Starts from"}</div>
          <div className="t2">{props.name || "No starting location"}</div>
        </div>
        <button ref={changeButton} className="pill" aria-label={props.editing ? "Close starting location" : "Change starting location"} aria-expanded={props.editing} onClick={toggleClickACB}>
          {props.editing ? "Close" : "Change"}
        </button>
      </div>
      {props.editing && (
        <>
          <PlaceSearchView autoFocus label="New starting location" placeholder="Search for a stop or an address" text={props.text} search={props.search} onTextChange={props.onTextChange} onSelect={selectACB} />
          {props.chosen && (
            <div className="row">
              <button className="pill" onClick={resetClickACB}>{props.usualName ? "Use usual start (" + props.usualName + ")" : "Remove starting location"}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
