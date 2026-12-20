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
          <strong>SL delays</strong>
          <p className="sub">{slRuleText(meetup)}</p>
        </div>
        {meetup.liveEnabled && (
          <div>
            <strong>Missed check-in</strong>
            <p className="sub">Missing check-in counts as late. If nobody checks in, everyone gets 0 rep.</p>
          </div>
        )}
      </div>
    </details>
  );
}
