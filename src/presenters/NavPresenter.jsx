import { observer } from "mobx-react-lite"
import { NavView } from "../views/NavView"
import { upcomingMeetups } from "../utilities"
import { totalReputation, onTimeStreak } from "../reputation"

const Nav = observer(
  function NavRenderer(props) {
    if (!props.model.profile) return null;

    function meetupSelectACB(meetupId) {
      props.model.setCurrentMeetupId(meetupId);
    }

    const { meetups, now, profile } = props.model;
    return (
      <NavView
        currentPath={props.model.currentPath}
        currentMeetupId={props.model.currentMeetupId}
        username={profile.username}
        rep={totalReputation(meetups, now, profile.uid)}
        streak={onTimeStreak(meetups, now, profile.uid)}
        meetups={upcomingMeetups(meetups, now, profile.uid)}
        onMeetupSelect={meetupSelectACB}
      />
    );
  }
);

export { Nav };
