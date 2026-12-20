import { observer } from "mobx-react-lite";
import { FriendRequestsView } from "../views/FriendRequestsView";
import { FriendRankingView } from "../views/FriendRankingView";
import { totalReputation } from "../reputation";
import { mutualFriends, visibleFriends } from "../utilities";

const LEADERBOARD_SIZE = 5;

// Friend requests and the best friends by rep, shown next to Home on desktop
const HomeAside = observer(
  function HomeAsideRenderer(props) {
    const { friends, friendRequests, profile } = props.model;

    function acceptRequestACB(request) {
      props.model.acceptRequest(request);
    }
    function declineRequestACB(request) {
      props.model.declineRequest(request);
    }
    function selectFriendACB(friend) {
      props.model.setCurrentFriend(friend.uid);
    }
    function withMutualCB(request) {
      return { ...request, mutual: mutualFriends(request, friends).length };
    }

    const me = {
      uid: profile.uid,
      username: profile.username,
      rep: props.model.historyReady ? totalReputation(props.model.meetups, props.model.now, profile.uid) : null,
      isMe: true,
    };

    return (
      <>
        {friendRequests.length > 0 && (
          <div className="col">
            <div className="label">Friend requests ({friendRequests.length})</div>
            <FriendRequestsView
              requests={friendRequests.map(withMutualCB)}
              onAccept={acceptRequestACB}
              onDecline={declineRequestACB}
              onSelect={selectFriendACB}
            />
          </div>
        )}
        <div className="col">
          <div className="label">Leaderboard</div>
          <div className="card">
            <FriendRankingView
              friends={visibleFriends(friends, me, "rep", "").slice(0, LEADERBOARD_SIZE)}
              ranked={true}
              searching={false}
              onSelect={selectFriendACB}
            />
          </div>
        </div>
      </>
    );
  }
);

export { HomeAside };
