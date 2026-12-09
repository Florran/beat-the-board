import { observer } from "mobx-react-lite";
import { FriendRequestsView } from "../views/FriendRequestsView";
import { FriendRankingView } from "../views/FriendRankingView";
import { totalReputation } from "../reputation";
import { AddFriendView } from "../views/AddFriendView";
import { matchingUsers, mutualFriends } from "../utilities";
import { FriendCodeView } from "../views/FriendCodeView";
import { SentRequestsView } from "../views/SentRequestsView";
import { BlockedUsersView } from "../views/BlockedUsersView";

const You = observer(
    function YouRenderer(props) {
        if (!props.model.profile) return null;

        function acceptRequestACB(request) {
            props.model.acceptRequest(request);
        }

        function declineRequestACB(request) {
            props.model.declineRequest(request);
        }

        function friendSearchTextACB(text) {
            props.model.setFriendSearchText(text);
        }

        function sendFriendRequestACB() {
            props.model.sendFriendRequest();
        }

        function pickSuggestionACB(user) {
            props.model.setFriendSearchText(user.username);
            props.model.sendFriendRequest();
        }

        function copyFriendCodeACB() {
            if (!navigator.clipboard) return;
            navigator.clipboard.writeText(props.model.profile.friendCode).then(copiedACB);
        }

        function copiedACB() {
            props.model.setFriendCodeCopied(true);
        }

        function cancelSentRequestACB(user) {
            props.model.cancelSentRequest(user);
        }

        function selectFriendACB(friend) {
            props.model.setCurrentFriend(friend.username);
        }

        function unblockUserACB(user) {
            props.model.unblockUser(user);
        }

        function usernameCB(user) {
            return user.username;
        }

        const excluded = [...props.model.friends, ...props.model.sentRequests, ...props.model.blockedUsers].map(usernameCB);
        const suggestions = matchingUsers(props.model.allUsers, props.model.friendSearchText, excluded);

        function withMutualCB(request) {
            return { ...request, mutual: mutualFriends(request, props.model.friends).length };
        }

        const requests = props.model.friendRequests.map(withMutualCB);

        const me = {
            username: props.model.profile.username,
            rep: totalReputation(props.model.meetups, props.model.now, props.model.profile.username),
            isMe: true,
        };

        return (
            <>
                <FriendCodeView
                    code={props.model.profile.friendCode}
                    copied={props.model.friendCodeCopied}
                    onCopy={copyFriendCodeACB}
                />
                <AddFriendView
                    text={props.model.friendSearchText}
                    message={props.model.addFriendMessage}
                    onTextChange={friendSearchTextACB}
                    onSend={sendFriendRequestACB}
                    suggestions={suggestions}
                    onPick={pickSuggestionACB}
                />
                {props.model.sentRequests.length > 0 && (
                    <SentRequestsView
                        sent={props.model.sentRequests}
                        onCancel={cancelSentRequestACB}
                    />
                )}
                {props.model.friendRequests.length > 0 && (
                    <FriendRequestsView
                        requests={requests}
                        onAccept={acceptRequestACB}
                        onDecline={declineRequestACB}
                    />
                )}
                <FriendRankingView
                    friends={[...props.model.friends, me]}
                    onSelect={selectFriendACB}
                />
                {props.model.blockedUsers.length > 0 && (
                    <BlockedUsersView
                        blocked={props.model.blockedUsers}
                        onUnblock={unblockUserACB}
                    />
                )}
            </>
        );
    }
);

export { You };
