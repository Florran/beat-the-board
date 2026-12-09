import { observer } from "mobx-react-lite";
import { FriendRequestsView } from "../views/FriendRequestsView";
import { FriendRankingView } from "../views/FriendRankingView";
import { totalReputation } from "../reputation";
import { AddFriendView } from "../views/AddFriendView";
import { matchingUsers, mutualFriends, recentFriends } from "../utilities";
import { FriendCodeView } from "../views/FriendCodeView";
import { SentRequestsView } from "../views/SentRequestsView";
import { BlockedUsersView } from "../views/BlockedUsersView";
import { SectionView } from "../views/SectionView";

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

        function toggleRequestsACB() {
            props.model.toggleSection("requests");
        }

        function togglePendingACB() {
            props.model.toggleSection("pending");
        }

        function toggleFriendsACB() {
            props.model.toggleSection("friends");
        }

        function toggleBlockedACB() {
            props.model.toggleSection("blocked");
        }

        const open = props.model.openSections;
        const recent = recentFriends(props.model.friends, 3);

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
                    <SectionView
                        title="Pending"
                        count={props.model.sentRequests.length}
                        open={open.includes("pending")}
                        onToggle={togglePendingACB}
                    >
                        <SentRequestsView
                            sent={props.model.sentRequests}
                            onCancel={cancelSentRequestACB}
                        />
                    </SectionView>
                )}
                {props.model.friendRequests.length > 0 && (
                    <SectionView
                        title="Requests"
                        count={props.model.friendRequests.length}
                        open={open.includes("requests")}
                        onToggle={toggleRequestsACB}
                    >
                        <FriendRequestsView
                            requests={requests}
                            onAccept={acceptRequestACB}
                            onDecline={declineRequestACB}
                        />
                    </SectionView>
                )}
                <SectionView
                    title="Friends"
                    count={props.model.friends.length}
                    open={open.includes("friends")}
                    onToggle={toggleFriendsACB}
                    preview={<FriendRankingView friends={recent} onSelect={selectFriendACB} />}
                >
                    <FriendRankingView
                        friends={[...props.model.friends, me]}
                        ranked={true}
                        onSelect={selectFriendACB}
                    />
                </SectionView>
                {props.model.blockedUsers.length > 0 && (
                    <SectionView
                        title="Blocked"
                        count={props.model.blockedUsers.length}
                        open={open.includes("blocked")}
                        onToggle={toggleBlockedACB}
                    >
                        <BlockedUsersView
                            blocked={props.model.blockedUsers}
                            onUnblock={unblockUserACB}
                        />
                    </SectionView>
                )}
            </>
        );
    }
);

export { You };
