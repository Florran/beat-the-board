import { useRef } from "react";
import { MapPin } from "lucide-react";
import { DatePickerView } from "./DatePickerView";
import { TimePickerView } from "./TimePickerView";
import { PlaceMapView } from "./PlaceMapView";
import { PageLayoutView } from "./PageLayoutView";
import { MissingDetailsView } from "./MissingDetailsView";

// The "New meetup" form. Only uses props, all values live in the model.
export function NewMeetupView(props) {
  const missingDialog = useRef(null);

  function titleInputACB(event) {
    props.onTitleChange(event.target.value);
  }
  function placeInputACB(event) {
    props.onPlaceChange(event.target.value);
  }
  function startInputACB(event) {
    props.onStartChange(event.target.value);
  }
  function coordSelectACB(coord) {
    props.onCoordSelect(coord);
  }
  function todayClickACB() {
    props.onDateChange(props.today);
  }
  function tomorrowClickACB() {
    props.onDateChange(props.tomorrow);
  }
  function graceInputACB(event) {
    props.onGraceChange(event.target.value);
  }
  function slExcuseInputACB(event) {
    props.onSlExcuseToggle(event.target.checked);
  }
  function repInputACB(event) {
    props.onRepToggle(event.target.checked);
  }
  function createClickACB() {
    if (props.onCreate()) window.location.hash = "#/";
    else missingDialog.current.showModal();
  }
  function cancelClickACB() {
    props.onCancel();
  }

  // The hits of a search, onSelect gets the one that is clicked
  function searchHits(places, onSelect) {
    function placeRowCB(place) {
      function placeClickACB() {
        onSelect(place);
      }

      return (
        <button key={place.id} className="placeRow" onClick={placeClickACB}>
          <MapPin size={16} />
          <span className="col">
            <span className="t2">{place.name}</span>
            <span className="sub">{place.detail}</span>
          </span>
        </button>
      );
    }

    if (!places) return null;
    if (places.length === 0) return <div className="sub">No places found</div>;
    return <div className="card col">{places.map(placeRowCB)}</div>;
  }

  function friendRowCB(friend) {
    function inviteToggleACB() {
      props.onInviteToggle(friend.uid);
    }

    return (
      <label key={friend.uid} className="between">
        <span className="col">
          <span className="t2">{friend.username}</span>
          <span className="sub">{friend.rep ?? "—"} rep</span>
        </span>
        <input type="checkbox" checked={props.invited.includes(friend.uid)} onChange={inviteToggleACB} />
      </label>
    );
  }

  const count = props.invited.length;
  const createText = count === 0 ? "Create" : "Create & send " + count + (count === 1 ? " invite" : " invites");

  let startHint = "Leave empty to start from your location or home stop. Only you can see this";
  if (props.startChosen) startHint = "Your route to this meetup starts here. Only you can see this";
  else if (props.start.trim() !== "") startHint = "Choose a place from the search to start there";

  const details = (
    <div className="col meetupForm">
      <div className="between">
        <h1 className="pageTitle">New meetup</h1>
        <a href="#/" className="pill" onClick={cancelClickACB}>Cancel</a>
      </div>

      <div className="label">What</div>
      <input className="input" placeholder="Fika" aria-label="What" aria-invalid={!!props.problems.title} value={props.title} onChange={titleInputACB} />

      <div className="label">Where & when</div>
      <input className="input" placeholder="Search for a stop or an address" aria-label="Location" aria-invalid={!!props.problems.place} value={props.place} onChange={placeInputACB} />
      {searchHits(props.places, props.onPlaceSelect)}
      <input className="input" aria-label="Starting location" aria-describedby="startHint" placeholder="Starting location (optional)" value={props.start} onChange={startInputACB} />
      {searchHits(props.starts, props.onStartSelect)}
      <div id="startHint" className="sub">{startHint}</div>
      <PlaceMapView coord={props.coord} onCoordSelect={coordSelectACB} />
      <div className="sub">
        {props.coord ? "Tap the map to adjust the position" : "Search for the place or tap the map to set the position"}
      </div>
      <div className="row">
        <button className={props.date === props.today ? "pill on" : "pill"} onClick={todayClickACB}>Today</button>
        <button className={props.date === props.tomorrow ? "pill on" : "pill"} onClick={tomorrowClickACB}>Tomorrow</button>
      </div>
      <div className="row meetupDateTime">
        <DatePickerView date={props.date} today={props.today} onDateChange={props.onDateChange} />
        <TimePickerView time={props.time} onTimeChange={props.onTimeChange} />
      </div>
      {props.needsLaterStart && <div className="sub">Choose a start time later than now</div>}
    </div>
  );

  const rulesAndInvites = (
    <>
      <label className="between card">
        <span className="col">
          <span className="t2">Counts for rep</span>
          <span className="sub">{props.repOn ? "Late arrivals lose rep" : "Casual meetup, no rep"}</span>
        </span>
        <input type="checkbox" role="switch" className="toggle" checked={props.repOn} onChange={repInputACB} />
      </label>

      <div className="card col">
        <label className="col">
          <span className="t2">Grace period (minutes)</span>
          <input className="input" type="number" min="0" max="60" step="1" aria-describedby={props.graceValid ? "graceHint" : "graceHint graceError"} aria-invalid={!props.graceValid} value={props.graceMinutes} onChange={graceInputACB} />
        </label>
        <div id="graceHint" className="sub">Check in within this many minutes after the start to count as on time, no check-in counts as late.</div>
        {!props.graceValid && <div id="graceError" className="sub error" role="alert">Enter a whole number from 0 to 60</div>}
        {props.repOn && (
          <label className="between">
            <span className="col">
              <span className="t2">Excuse SL delays</span>
              <span className="sub">Being late by no more than the SL delay gives 0 rep instead of −1.</span>
            </span>
            <input type="checkbox" role="switch" className="toggle" checked={props.slExcuse} onChange={slExcuseInputACB} />
          </label>
        )}
      </div>

      <div className="label">Invite</div>
      <div className="card col">
        {props.friends.map(friendRowCB)}
      </div>

      {/* gray but not disabled for real, since a click tells what is missing */}
      <button className="btn" aria-disabled={!props.canCreate} onClick={createClickACB}>{createText}</button>
      <MissingDetailsView dialogRef={missingDialog} details={Object.values(props.problems)} />
    </>
  );

  return (
    <PageLayoutView asideTitle="Rules" aside={rulesAndInvites} stackOnMobile>
      {details}
    </PageLayoutView>
  );
}
