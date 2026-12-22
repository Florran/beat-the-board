import { observer } from "mobx-react-lite"
import { NavView } from "../views/NavView"
import { upcomingMeetups } from "../utilities"
import { JoinMeetup } from "./JoinMeetupPresenter"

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
        meetups={upcomingMeetups(meetups, now, profile.uid)}
        onMeetupSelect={meetupSelectACB}
      >
        <JoinMeetup model={props.model} inputId="navJoinCode" />
      </NavView>
    );
  }
);

export { Nav };
