import { observer } from "mobx-react-lite";
import { HomeHeaderView } from "../views/HomeHeaderView";
import { pendingInvites, pastMeetups } from "../utilities";
import { InvitesView } from "../views/InvitesView";
import { PastMeetupsView } from "../views/PastMeetupsView";
import { totalHonor, honorChange } from "../honor";

const Home = observer(
  function HomeRenderer(props) {
    if (!props.model.profile) return null;

    function answerInviteACB(meetupId, answer) {
      props.model.answerInvite(meetupId, answer);
    }

    const invites = pendingInvites(props.model.meetups);
    const past = pastMeetups(props.model.meetups, props.model.now);
    function withHonorCB(meetup) {
      return { ...meetup, honor: honorChange(meetup, props.model.now, props.model.profile.username) };
    }
    const pastWithHonor = past.map(withHonorCB);

    return (
      <>
        <HomeHeaderView
          username={props.model.profile.username}
          streak={props.model.profile.streak}
          rep={totalHonor(props.model.meetups, props.model.now, props.model.profile.username)}
        />
        {invites.length > 0 && <InvitesView  invites={invites} onAnswer={answerInviteACB}  />}
                {past.length > 0 && <PastMeetupsView meetups={pastWithHonor} />}
      </>
    )
  }
);

export { Home };
