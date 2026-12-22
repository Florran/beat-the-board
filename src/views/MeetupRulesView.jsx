import { ChevronDown, Star } from "lucide-react";
import { slRuleText } from "../utilities";

export function MeetupRulesView(props) {
  const { meetup } = props;
  const grace = meetup.graceMinutes ? meetup.graceMinutes + " min grace" : "No grace period";

  if (meetup.repOn === false) {
    return <div className="card">Casual meetup · No rep · {grace}</div>;
  }

  return (
    <details className="card meetupRules">
      <summary className="between">
        <span className="row">
          <Star size={16} className="star" />
          <span>Counts for rep <span className="sub">· {grace}</span></span>
        </span>
        <span className="row">Rules <ChevronDown size={16} /></span>
      </summary>
      <div className="ruleDetails">
        <div>
          <strong>Rep</strong>
          <p className="sub">On time: +1. Late{meetup.liveEnabled && " or no check-in"}: −1. Excused by SL or the group: 0.</p>
        </div>
        <div>
          <strong>SL delays</strong>
          <p className="sub">{slRuleText(meetup)}</p>
        </div>
        {meetup.liveEnabled && (
          <div>
            <strong>Missed check-in</strong>
            <p className="sub">Missing check-in counts as late. If nobody checks in, everyone gets 0 rep.</p>
          </div>
        )}
        {meetup.liveEnabled && (
          <div>
            <strong>Not in time</strong>
            <p className="sub">When someone checks in, the others can vote that they aren't here. It takes more than half, until 30 minutes after the grace period, or after a later check-in. Otherwise the check-in counts.</p>
          </div>
        )}
      </div>
    </details>
  );
}
