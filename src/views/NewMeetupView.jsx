import { MapPin } from "lucide-react";
import { PlaceMapView } from "./PlaceMapView";
import { PageLayoutView } from "./PageLayoutView";

// The "New meetup" form. Only uses props, all values live in the model.
export function NewMeetupView(props) {
  function titleInputACB(event) {
    props.onTitleChange(event.target.value);
  }
  function placeInputACB(event) {
    props.onPlaceChange(event.target.value);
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
  function dateInputACB(event) {
    props.onDateChange(event.target.value);
  }
  function timeInputACB(event) {
    props.onTimeChange(event.target.value);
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
    props.onCreate();
    window.location.hash = "#/";
  }
  function cancelClickACB() {
    props.onCancel();
  }

  function placeRowCB(place) {
    function placeClickACB() {
      props.onPlaceSelect(place);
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

  const details = (
    <div className="col meetupForm">
      <div className="between">
        <h1 className="pageTitle">New meetup</h1>
        <a href="#/" className="pill" onClick={cancelClickACB}>Cancel</a>
      </div>

      <div className="label">What</div>
      <input className="input" placeholder="Fika" value={props.title} onChange={titleInputACB} />

      <div className="label">Where & when</div>
      <input className="input" placeholder="Search for a stop or an address" value={props.place} onChange={placeInputACB} />
      {props.places && (props.places.length > 0
        ? <div className="card col">{props.places.map(placeRowCB)}</div>
        : <div className="sub">No places found</div>)}
      <PlaceMapView coord={props.coord} onCoordSelect={coordSelectACB} />
      <div className="sub">
        {props.coord ? "Tap the map to adjust the position" : "Search above or tap the map to set the position"}
      </div>
      <div className="row">
        <button className={props.date === props.today ? "pill on" : "pill"} onClick={todayClickACB}>Today</button>
        <button className={props.date === props.tomorrow ? "pill on" : "pill"} onClick={tomorrowClickACB}>Tomorrow</button>
      </div>
      <div className="row">
        <input className="input" type="date" min={props.today} value={props.date} onChange={dateInputACB} />
        <input className="input" type="time" value={props.time} onChange={timeInputACB} />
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

      <button className="btn" disabled={!props.canCreate} onClick={createClickACB}>
        {createText}
      </button>
    </>
  );

  return (
    <PageLayoutView asideTitle="Rules" aside={rulesAndInvites} stackOnMobile>
      {details}
    </PageLayoutView>
  );
}
