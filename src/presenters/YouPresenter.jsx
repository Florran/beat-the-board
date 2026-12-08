import { observer } from "mobx-react-lite";
import { FriendRequestsView } from "../views/FriendRequestsView";
import { FriendRankingView } from "../views/FriendRankingView";
import { totalReputation } from "../reputation";
const You = observer(
    function YouRenderer(props) {
        if (!props.model.profile) return null;

        function acceptRequestACB(request) {
            props.model.acceptRequest(request);
        }

        function declineRequestACB(request) {
            props.model.declineRequest(request);
        }

        const me = {
            username: props.model.profile.username,
            rep: totalReputation(props.model.meetups, props.model.now, props.model.profile.username),
            isMe: true,
        };

        return (
            <>
                {props.model.friendRequests.length > 0 && (
                    <FriendRequestsView
                        requests={props.model.friendRequests}
                        onAccept={acceptRequestACB}
                        onDecline={declineRequestACB}
                    />
                )}
                <FriendRankingView friends={[...props.model.friends, me]} />
            </>
        );
    }
);

export { You };
