import { observer } from "mobx-react-lite";
import { FriendProfileView } from "../views/FriendProfileView";

const FriendProfile = observer(
    function FriendProfileRenderer(props) {
        function isCurrentFriendCB(friend) {
            return friend.username === props.model.currentFriendUsername;
        }

        const friend = props.model.friends.find(isCurrentFriendCB);

        if (!friend) return <a href="#/you">No friend chosen. Back to You</a>;

        function removeACB() {
            props.model.setFriendToRemove(friend.username);
        }

        function confirmRemoveACB() {
            props.model.removeFriend(friend.username);
        }

        function cancelRemoveACB() {
            props.model.setFriendToRemove(null);
        }

        return (
            <FriendProfileView
                friend={friend}
                confirmingRemove={props.model.friendToRemove === friend.username}
                onRemove={removeACB}
                onConfirmRemove={confirmRemoveACB}
                onCancelRemove={cancelRemoveACB}
            />
        );
    }
);

export { FriendProfile };