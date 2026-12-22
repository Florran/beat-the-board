import { observer } from "mobx-react-lite";
import { AddFriendView } from "../views/AddFriendView";
import { SectionView } from "../views/SectionView";
import { SentRequestsView } from "../views/SentRequestsView";
import { FriendRequestsView } from "../views/FriendRequestsView";
import { FriendFilterView } from "../views/FriendFilterView";
import { FriendRankingView } from "../views/FriendRankingView";
import { BlockedUsersView } from "../views/BlockedUsersView";
import { totalReputation } from "../ReputationModel";
import { friendSuggestions, mutualFriends, visibleFriends } from "../utilities";

// Adding friends, requests, the friend list and blocked users
const Friends = observer(
    function FriendsRenderer(props) {
        const { friends, friendRequests, sentRequests, blockedUsers, openSections, profile } = props.model;

        function friendSearchTextACB(text) {
            props.model.setFriendSearchText(text);
        }

        function sendFriendRequestACB() {
            props.model.sendFriendRequest();
        }

        function pickSuggestionACB(user) {
            props.model.sendFriendRequestTo(user);
        }

        function cancelSentRequestACB(user) {
            props.model.cancelSentRequest(user);
        }

        function acceptRequestACB(request) {
            props.model.acceptRequest(request);
        }

        function declineRequestACB(request) {
            props.model.declineRequest(request);
        }

        function selectFriendACB(friend) {
            props.model.setCurrentFriend(friend.uid);
        }

        function friendFilterTextACB(text) {
            props.model.setFriendFilterText(text);
        }

        function sortFriendsACB(sort) {
            props.model.setFriendSort(sort);
        }

        function unblockUserACB(user) {
            props.model.unblockUser(user);
        }

        function toggleSectionACB(name) {
            props.model.toggleSection(name);
        }

        function withMutualCB(request) {
            return { ...request, mutual: mutualFriends(request, friends).length };
        }

        const suggestions = friendSuggestions(props.model.foundUsers, props.model.friendSearchText, friends, sentRequests, blockedUsers);

        const me = {
            uid: profile.uid,
            username: profile.username,
            rep: props.model.historyReady ? totalReputation(props.model.meetups, props.model.now, profile.uid) : null,
            isMe: true,
        };
        const friendList = visibleFriends(friends, me, props.model.friendSort, props.model.friendFilterText);
        const ranked = props.model.friendSort === "rep";
        const searching = props.model.friendFilterText.trim() !== "";

        return (
            <>
                <AddFriendView
                    text={props.model.friendSearchText}
                    message={props.model.addFriendMessage}
                    onTextChange={friendSearchTextACB}
                    onSend={sendFriendRequestACB}
                    suggestions={suggestions}
                    onPick={pickSuggestionACB}
                />
                {sentRequests.length > 0 && (
                    <SectionView
                        name="pending"
                        title="Pending"
                        count={sentRequests.length}
                        open={openSections.includes("pending")}
                        onToggle={toggleSectionACB}
                    >
                        <SentRequestsView sent={sentRequests} onCancel={cancelSentRequestACB} />
                    </SectionView>
                )}
                {friendRequests.length > 0 && (
                    <SectionView
                        name="requests"
                        title="Requests"
                        count={friendRequests.length}
                        open={openSections.includes("requests")}
                        onToggle={toggleSectionACB}
                    >
                        <FriendRequestsView
                            requests={friendRequests.map(withMutualCB)}
                            onAccept={acceptRequestACB}
                            onDecline={declineRequestACB}
                            onSelect={selectFriendACB}
                        />
                    </SectionView>
                )}
                <SectionView
                    name="friends"
                    title="Friends"
                    count={friends.length}
                    open={openSections.includes("friends") || searching}
                    onToggle={toggleSectionACB}
                    controls={
                        <FriendFilterView
                            text={props.model.friendFilterText}
                            onTextChange={friendFilterTextACB}
                            sortBy={props.model.friendSort}
                            onSort={sortFriendsACB}
                        />
                    }
                    preview={
                        <FriendRankingView
                            friends={friendList.slice(0, 3)}
                            ranked={ranked}
                            searching={searching}
                            loading={!props.model.friendsLoaded && !props.model.syncErrors.friendsListener}
                            error={props.model.syncErrors.friendsListener}
                            onSelect={selectFriendACB}
                        />
                    }
                >
                    <FriendRankingView
                        friends={friendList}
                        ranked={ranked}
                        searching={searching}
                        loading={!props.model.friendsLoaded && !props.model.syncErrors.friendsListener}
                        error={props.model.syncErrors.friendsListener}
                        onSelect={selectFriendACB}
                    />
                </SectionView>
                {blockedUsers.length > 0 && (
                    <SectionView
                        name="blocked"
                        title="Blocked"
                        count={blockedUsers.length}
                        open={openSections.includes("blocked")}
                        onToggle={toggleSectionACB}
                    >
                        <BlockedUsersView blocked={blockedUsers} onUnblock={unblockUserACB} />
                    </SectionView>
                )}
            </>
        );
    }
);

export { Friends };
