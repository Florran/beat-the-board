import { observer } from "mobx-react-lite";
import { ReputationView } from "../views/ReputationView";
import { totalReputation, onTimeStreak, punctualityStats, titleProgress, rankNames } from "../ReputationModel";

export const Reputation = observer(
  function ReputationRenderer(props) {
    const { meetups, now, profile } = props.model;
    if (!props.model.historyReady) {
      return <ReputationView loading error={props.model.syncErrors.meetupsListener} />;
    }
    const rep = totalReputation(meetups, now, profile.uid);

    return (
      <ReputationView
        rep={rep}
        streak={onTimeStreak(meetups, now, profile.uid)}
        stats={punctualityStats(meetups, now, profile.uid)}
        ranks={rankNames}
        level={titleProgress(rep)}
      />
    );
  }
);
