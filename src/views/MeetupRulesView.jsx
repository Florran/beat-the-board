import { slRuleText } from "../utilities";

export function MeetupRulesView(props) {
  return (
    <div className="sub">
      <div>{props.meetup.repOn === false ? "Casual meetup, no rep" : "Counts for rep"}</div>
      <div>Grace period: {props.meetup.graceMinutes ?? 0} min</div>
      {props.meetup.repOn !== false && (
        <div>SL delays: {slRuleText(props.meetup)}</div>
      )}
      {props.meetup.repOn !== false && props.meetup.liveEnabled && <div>No check-in counts as late, unless nobody checks in</div>}
    </div>
  );
}
