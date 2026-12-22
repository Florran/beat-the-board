import { observer } from "mobx-react-lite";
import { FriendProfileView } from "../views/FriendProfileView";
import { SuspenseView } from "../views/SuspenseView";
import { NothingChosenView } from "../views/NothingChosenView";
import { mutualFriends } from "../utilities";

const FriendProfile = observer(
    function FriendProfileRenderer(props) {
        function isCurrentUserCB(user) {
            return user.uid === props.model.currentFriendUid;
        }

        const friend = props.model.friends.find(isCurrentUserCB);
        const request = props.model.friendRequests.find(isCurrentUserCB);
        const user = friend || request;

        if (!user && props.model.currentFriendUid && !props.model.friendsLoaded) {
            const error = props.model.syncErrors.friendsListener;
            return <SuspenseView promise="loading" error={error && { message: error }} />;
        }
        if (!user) return <NothingChosenView page="friend" />;

        function acceptACB() {
            props.model.acceptRequest(user);
        }

        function declineACB() {
            props.model.declineRequest(user);
        }

        function removeACB() {
            props.model.setFriendToRemove(user.uid);
        }

        function confirmRemoveACB() {
            props.model.removeFriend(user.uid);
        }

        function cancelRemoveACB() {
            props.model.setFriendToRemove(null);
        }

        function blockACB() {
            props.model.setFriendToBlock(user.uid);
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
                confirmingRemove={props.model.friendToRemove === user.uid}
                onRemove={removeACB}
                onConfirmRemove={confirmRemoveACB}
                onCancelRemove={cancelRemoveACB}
                confirmingBlock={props.model.friendToBlock === user.uid}
                onBlock={blockACB}
                onConfirmBlock={confirmBlockACB}
                onCancelBlock={cancelBlockACB}
            />
        );
    }
);

export { FriendProfile };
