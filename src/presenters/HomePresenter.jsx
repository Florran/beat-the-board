import { observer } from "mobx-react-lite";
import { HomeHeaderView } from "../views/HomeHeaderView";


const Home = observer(
  function HomeRenderer(props) {
    if (!props.model.profile) return null;
    return (
      <HomeHeaderView
        username={props.model.profile.username}
        streak={props.model.profile.streak}
        rep={props.model.profile.rep}
      />
    )
  }
);

export { Home };
