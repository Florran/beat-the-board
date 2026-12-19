export function MeetupRulesView(props) {
  function slText() {
    if (props.meetup.slExcuse === false) return "no exception";
    return props.meetup.liveEnabled ? "excuse being equally late (0 rep)" : "excused (0 rep if late)";
  }

  return (
    <div className="sub">
      <div>{props.meetup.repOn === false ? "Casual meetup, no rep" : "Counts for rep"}</div>
      <div>Grace period: {props.meetup.graceMinutes ?? 0} min</div>
      {props.meetup.repOn !== false && (
        <div>SL delays: {slText()}</div>
      )}
      {props.meetup.repOn !== false && props.meetup.liveEnabled && <div>No check-in counts as late, unless nobody checks in</div>}
    </div>
  );
}
