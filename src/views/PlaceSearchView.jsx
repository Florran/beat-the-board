import { useId, useState } from "react";
import { MapPin } from "lucide-react";

// A text field with a drop-down of matching places, used with the mouse or the arrow keys and Enter.
// Which row is marked and if the list is open only matter here, so they are not in the model
export function PlaceSearchView(props) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [markedId, setMarkedId] = useState(null);
  const [oldPlaces, setOldPlaces] = useState(null); // hits for the text before the last change, until a new search starts

  const { places, searching, error } = props.search;
  const hits = places || [];
  const showList = open && props.text.trim().length >= 2 && (searching || !!error || !!places);
  const markedIndex = hits.findIndex(isMarkedCB);

  function isMarkedCB(place) {
    return place.id === markedId;
  }
  function textInputACB(event) {
    setOpen(true);
    setMarkedId(null);
    setOldPlaces(places);
    props.onTextChange(event.target.value);
  }
  function openACB() {
    setOpen(true);
  }
  function closeACB() {
    setOpen(false);
    setMarkedId(null);
  }
  function select(place) {
    closeACB();
    props.onSelect(place);
  }
  function mark(index) {
    setMarkedId(hits[index].id);
    document.getElementById(optionId(index)).scrollIntoView({ block: "nearest" });
  }
  function optionId(index) {
    return listId + "-" + index;
  }

  function keyDownACB(event) {
    if (event.key === "Escape") closeACB();
    if (event.key === "ArrowDown") openACB();
    if (!showList || hits.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault(); // the text cursor should stay where it is
      mark((markedIndex + 1) % hits.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      mark(markedIndex <= 0 ? hits.length - 1 : markedIndex - 1);
    } else if (event.key === "Enter" && (markedIndex >= 0 || places !== oldPlaces)) {
      event.preventDefault();
      select(hits[Math.max(markedIndex, 0)]); // the first hit when none is marked
    }
  }

  // keeps the focus in the field, which would otherwise close the list before the click
  function listPressACB(event) {
    event.preventDefault();
  }

  function optionCB(place, index) {
    function optionClickACB() {
      select(place);
    }

    return (
      <div key={place.id} id={optionId(index)} role="option" aria-selected={index === markedIndex} className="placeRow" onClick={optionClickACB}>
        <MapPin size={16} />
        <span className="col">
          <span className="t2">{place.name}</span>
          <span className="sub">{place.detail}</span>
        </span>
      </div>
    );
  }

  let message = null;
  if (searching) message = "Searching…";
  else if (error) message = "Could not search for places, change the text to try again";
  else if (places && places.length === 0) message = "No places found";

  return (
    <div className="placeSearch">
      <input
        className="input"
        role="combobox"
        autoComplete="off"
        autoFocus={props.autoFocus}
        aria-label={props.label}
        aria-invalid={props.invalid}
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={showList && markedIndex >= 0 ? optionId(markedIndex) : undefined}
        placeholder={props.placeholder}
        value={props.text}
        onChange={textInputACB}
        onFocus={openACB}
        onClick={openACB}
        onBlur={closeACB}
        onKeyDown={keyDownACB}
      />
      {showList && (
        <div className="placeList" tabIndex={-1} onMouseDown={listPressACB}>
          {message && <div className={error ? "sub error" : "sub"} role="status">{message}</div>}
          <div id={listId} role="listbox" aria-label={props.label}>{hits.map(optionCB)}</div>
        </div>
      )}
    </div>
  );
}
