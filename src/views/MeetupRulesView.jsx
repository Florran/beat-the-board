export function MeetupRulesView(props) {
  return (
    <div className="sub">
      <div>{props.meetup.repOn === false ? "Casual meetup, no rep" : "Counts for rep"}</div>
      <div>Grace period: {props.meetup.graceMinutes ?? 0} min</div>
      {props.meetup.repOn !== false && (
        <div>SL delays: {props.meetup.slExcuse === false ? "no exception" : "excused (0 rep if late)"}</div>
      )}
    </div>
  );
}
