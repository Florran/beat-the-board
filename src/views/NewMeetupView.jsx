// The "New meetup" form. Only uses props, all values live in the model.
export function NewMeetupView(props) {
  function titleInputACB(event) {
    props.onTitleChange(event.target.value);
  }
  function placeInputACB(event) {
    props.onPlaceChange(event.target.value);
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
  function createClickACB() {
    props.onCreate();
    window.location.hash = "#/";
  }
  function cancelClickACB() {
    props.onCancel();
  }

  function friendRowCB(friend) {
    function inviteToggleACB() {
      props.onInviteToggle(friend.username);
    }

    return (
      <label key={friend.username} className="between">
        <span className="col">
          <span className="t2">{friend.username}</span>
          <span className="sub">{friend.rep} rep</span>
        </span>
        <input type="checkbox" checked={props.invited.includes(friend.username)} onChange={inviteToggleACB} />
      </label>
    );
  }

  const count = props.invited.length;
  const createText = count === 0 ? "Create" : "Create & send " + count + (count === 1 ? " invite" : " invites");

  return (
    <div className="col">
      <a href="#/" className="sub" onClick={cancelClickACB}>Cancel</a>
      <div className="t2">New meetup</div>

      <div className="label">What</div>
      <input className="input" placeholder="Fika" value={props.title} onChange={titleInputACB} />

      <div className="label">Where & when</div>
      <input className="input" placeholder="Café String, Mariatorget" value={props.place} onChange={placeInputACB} />
      <div className="row">
        <button className={props.date === props.today ? "pill on" : "pill"} onClick={todayClickACB}>Today</button>
        <button className={props.date === props.tomorrow ? "pill on" : "pill"} onClick={tomorrowClickACB}>Tomorrow</button>
      </div>
      <div className="row">
        <input className="input" type="date" min={props.today} value={props.date} onChange={dateInputACB} />
        <input className="input" type="time" value={props.time} onChange={timeInputACB} />
      </div>

      <div className="label">Invite</div>
      <div className="card col">
        {props.friends.map(friendRowCB)}
      </div>

      <button className="btn" disabled={!props.canCreate} onClick={createClickACB}>
        {createText}
      </button>
    </div>
  );
}
