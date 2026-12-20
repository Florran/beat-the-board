import { Flame, Ghost, TrainFront, Footprints, Sprout, CalendarCheck, ShieldCheck, Clock, Target, Crown } from "lucide-react";

const rankIcons = {
  Ghost, "Missed the train": TrainFront, "Running late": Footprints,
  "Fresh start": Sprout, Regular: CalendarCheck, Reliable: ShieldCheck,
  Punctual: Clock, "On the dot": Target, Clockwork: Crown,
};

export function ReputationView(props) {
  if (props.loading) {
    return <div className="card" role="status">
      {props.error ? "Reputation unavailable. Reload to reconnect." : "Loading reputation…"}
    </div>;
  }

  const { title, next, repLeft, progress } = props.level;
  const { onTimePercent, minutesEarly } = props.stats;
  const current = props.ranks.indexOf(title);
  const Icon = rankIcons[title] || Clock;

  function stopCB(name, index) {
    const state = index < current ? "passed" : index === current ? "current" : "";
    return <span key={name} className={state} title={name} />;
  }

  return (
    <div className="hero repCard">
      <div className="between">
        <div className="repIdentity">
          <Icon size={27} aria-hidden="true" />
          <div>
            <div className="repCaption">Rank {current + 1} of {props.ranks.length}</div>
            <div className={title.length > 12 ? "repTitle long" : "repTitle"}>{title}</div>
          </div>
        </div>
        <div className="repStreak" title="Meetups in a row on time">
          <div className="repCaption">On-time streak</div>
          <div className={props.streak ? "repTitle active" : "repTitle"}>
            <Flame aria-hidden="true" size={24} />{props.streak}
          </div>
        </div>
      </div>
      <div className="repStops" role="img" aria-label={"Ranks in order: " + props.ranks.join(", ")} style={{ "--progress": progress }}>
        {props.ranks.map(stopCB)}
      </div>
      <div className="between repGoal">
        <strong>{props.rep} rep</strong>
        <span>{next ? <>{repLeft} rep to <b>{next}</b></> : "Highest rank reached"}</span>
      </div>
      <div className="repStats">
        {onTimePercent === null ? "No counted meetups yet" : onTimePercent + "% on time"}
        {minutesEarly > 0 && " · " + minutesEarly + " min early"}
      </div>
    </div>
  );
}
