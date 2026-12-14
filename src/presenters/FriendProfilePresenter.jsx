import { observer } from "mobx-react-lite";
import { FriendProfileView } from "../views/FriendProfileView";
import { mutualFriends } from "../utilities";

const FriendProfile = observer(
    function FriendProfileRenderer(props) {
        function isCurrentUserCB(user) {
            return user.username === props.model.currentFriendUsername;
        }

        const friend = props.model.friends.find(isCurrentUserCB);
        const request = props.model.friendRequests.find(isCurrentUserCB);
        const user = friend || request;

        if (!user) return <a href="#/you">No friend chosen. Back to You</a>;

        function acceptACB() {
            props.model.acceptRequest(user);
        }

        function declineACB() {
            props.model.declineRequest(user);
        }

        function removeACB() {
            props.model.setFriendToRemove(user.username);
        }

        function confirmRemoveACB() {
            props.model.removeFriend(user.username);
        }

        function cancelRemoveACB() {
            props.model.setFriendToRemove(null);
        }

        function blockACB() {
            props.model.setFriendToBlock(user.username);
        }

        function confirmBlockACB() {
            props.model.blockUser(user);
        }

        function cancelBlockACB() {
            props.model.setFriendToBlock(null);
        }

        return (
            <FriendProfileView
                friend={user}
                isRequest={!friend}
                mutual={mutualFriends(user, props.model.friends).length}
                onAccept={acceptACB}
                onDecline={declineACB}
                confirmingRemove={props.model.friendToRemove === user.username}
                onRemove={removeACB}
                onConfirmRemove={confirmRemoveACB}
                onCancelRemove={cancelRemoveACB}
                confirmingBlock={props.model.friendToBlock === user.username}
                onBlock={blockACB}
                onConfirmBlock={confirmBlockACB}
                onCancelBlock={cancelBlockACB}
            />
        );
    }
);

export { FriendProfile };