import { observer } from "mobx-react-lite";
import { FriendRequestsView } from "../views/FriendRequestsView";
import { FriendRankingView } from "../views/FriendRankingView";
import { AsideSectionView } from "../views/AsideSectionView";
import { totalReputation } from "../ReputationModel";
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
          <AsideSectionView title="Friend requests" count={friendRequests.length}>
            <FriendRequestsView
              requests={friendRequests.map(withMutualCB)}
              onAccept={acceptRequestACB}
              onDecline={declineRequestACB}
              onSelect={selectFriendACB}
            />
          </AsideSectionView>
        )}
        <AsideSectionView title="Leaderboard" card>
          <FriendRankingView
            friends={visibleFriends(friends, me, "rep", "").slice(0, LEADERBOARD_SIZE)}
            ranked={true}
            searching={false}
            loading={!props.model.friendsLoaded && !props.model.syncErrors.friendsListener}
            error={props.model.syncErrors.friendsListener}
            onSelect={selectFriendACB}
          />
        </AsideSectionView>
      </>
    );
  }
);

export { HomeAside };
