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

        function blockACB() {
            props.model.setFriendToBlock(friend.username);
        }

        function confirmBlockACB() {
            props.model.blockUser(friend);
        }

        function cancelBlockACB() {
            props.model.setFriendToBlock(null);
        }

        return (
            <FriendProfileView
                friend={friend}
                confirmingRemove={props.model.friendToRemove === friend.username}
                onRemove={removeACB}
                onConfirmRemove={confirmRemoveACB}
                onCancelRemove={cancelRemoveACB}
                confirmingBlock={props.model.friendToBlock === friend.username}
                onBlock={blockACB}
                onConfirmBlock={confirmBlockACB}
                onCancelBlock={cancelBlockACB}
            />
        );
    }
);

export { FriendProfile };