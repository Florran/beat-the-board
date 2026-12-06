import { observer } from "mobx-react-lite";
import { HomeHeaderView } from "../views/HomeHeaderView";
import { pendingInvites } from "../utilities";
import { InvitesView } from "../views/InvitesView";



const Home = observer(
  function HomeRenderer(props) {
    if (!props.model.profile) return null;

    function answerInviteACB(meetupId, answer) {
      props.model.answerInvite(meetupId, answer);
    }

    const invites = pendingInvites(props.model.meetups);

    return (
      <>
        <HomeHeaderView
          username={props.model.profile.username}
          streak={props.model.profile.streak}
          rep={props.model.profile.rep}
        />
        {invites.length > 0 && <InvitesView invites={invites} onAnswer={answerInviteACB} />}
      </>
    )
  }
);

export { Home };
