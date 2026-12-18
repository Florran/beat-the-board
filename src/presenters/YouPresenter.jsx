import { observer } from "mobx-react-lite";
import { FriendRequestsView } from "../views/FriendRequestsView";
import { FriendRankingView } from "../views/FriendRankingView";
import { totalReputation } from "../reputation";
import { AddFriendView } from "../views/AddFriendView";
import { matchingUsers, mutualFriends, sortFriends, filterFriends } from "../utilities";
import { FriendCodeView } from "../views/FriendCodeView";
import { SentRequestsView } from "../views/SentRequestsView";
import { BlockedUsersView } from "../views/BlockedUsersView";
import { SectionView } from "../views/SectionView";
import { FriendFilterView } from "../views/FriendFilterView";
import { DarkModeView } from "../views/DarkModeView";
import { GoogleAuth } from "./GoogleAuthPresenter";
import { HomeStopView } from "../views/HomeStopView";
import { MyLocationView } from "../views/MyLocationView";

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
            props.model.setFriendSearchText(user.friendCode); // usernames are not unique, the code is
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
            props.model.setCurrentFriend(friend.uid);
        }

        function unblockUserACB(user) {
            props.model.unblockUser(user);
        }

        function toggleDarkModeACB() {
            props.model.toggleDarkMode();
        }

        function uidCB(user) {
            return user.uid;
        }

        function homeStopTextACB(text) {
            props.model.setHomeStopSearchText(text);
        }

        function pickHomeStopACB(stop) {
            props.model.chooseHomeStop(stop);
        }

        function useMyLocationACB(use) {
            props.model.setUseMyLocation(use);
        }

        function retryMyLocationACB() {
            props.model.retryMyLocation();
        }

        function myLocationStatus() {
            const hasHomeStop = !!props.model.homeStop;
            if (!props.model.useMyLocation) return hasHomeStop ? "Off, routes start at your home stop" : "Off, set a home stop or turn this on";
            if (props.model.myLocationError) return hasHomeStop ? "Couldn't get your location, using your home stop" : "Couldn't get your location, and you have no home stop";
            if (!props.model.myLocation) return "Finding your location...";
            return "Routes start from where you are";
        }

        function myPlaceText() {
            const location = props.model.myLocation;
            const place = props.model.myPlacePromiseState.data;
            if (!props.model.useMyLocation || !location) return null;
            if (place) return "Near " + place;
            return location[0].toFixed(4) + ", " + location[1].toFixed(4);
        }

        const excluded = [...props.model.friends, ...props.model.sentRequests, ...props.model.blockedUsers].map(uidCB);
        const suggestions = matchingUsers(props.model.foundUsers, props.model.friendSearchText, excluded).slice(0, 5);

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

        const me = {
            uid: props.model.profile.uid,
            username: props.model.profile.username,
            rep: totalReputation(props.model.meetups, props.model.now, props.model.profile.uid),
            isMe: true,
        };

        function sortFriendsACB(sort) {
            props.model.setFriendSort(sort);
        }

        function friendFilterTextACB(text) {
            props.model.setFriendFilterText(text);
        }

        function withRankCB(friend, index) {
            return { ...friend, rank: index + 1 };
        }

        // Leaderboard includes the user and keeps the real rank when searching, Recent only shows friends
        const sortBy = props.model.friendSort;
        const filterText = props.model.friendFilterText;
        const friendList = sortBy === "rep"
            ? filterFriends(sortFriends([...props.model.friends, me], "rep").map(withRankCB), filterText)
            : filterFriends(sortFriends(props.model.friends, "recent"), filterText);
        const searching = filterText.trim() !== "";
        const emptyText = searching ? "No friends found" : "No friends yet";
        const previewList = friendList.slice(0, 3);

        return (
            <>
                <FriendCodeView
                    code={props.model.profile.friendCode}
                    copied={props.model.friendCodeCopied}
                    onCopy={copyFriendCodeACB}
                />
                <HomeStopView
                    stop={props.model.homeStop}
                    text={props.model.homeStopSearchText}
                    stops={props.model.homeStopSearchPromiseState.data}
                    onTextChange={homeStopTextACB}
                    onPick={pickHomeStopACB}
                />
                <MyLocationView
                    on={props.model.useMyLocation}
                    status={myLocationStatus()}
                    place={myPlaceText()}
                    failed={!!props.model.myLocationError}
                    onRetry={retryMyLocationACB}
                    onToggle={useMyLocationACB}
                />
                <AddFriendView
                    text={props.model.friendSearchText}
                    message={props.model.addFriendMessage}
                    onTextChange={friendSearchTextACB}
                    onSend={sendFriendRequestACB}
                    suggestions={suggestions}
                    onPick={pickSuggestionACB}
                />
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
                            onSelect={selectFriendACB}
                        />
                    </SectionView>
                )}
                <SectionView
                    title="Friends"
                    count={props.model.friends.length}
                    open={open.includes("friends") || searching}
                    onToggle={toggleFriendsACB}
                    controls={
                        <FriendFilterView
                            text={filterText}
                            onTextChange={friendFilterTextACB}
                            sortBy={sortBy}
                            onSort={sortFriendsACB}
                        />
                    }
                    preview={<FriendRankingView friends={previewList} ranked={sortBy === "rep"} emptyText={emptyText} onSelect={selectFriendACB} />}
                >
                    <FriendRankingView
                        friends={friendList}
                        ranked={sortBy === "rep"}
                        emptyText={emptyText}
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
                <DarkModeView
                    darkMode={props.model.darkMode}
                    onToggle={toggleDarkModeACB}
                />
                <GoogleAuth model={props.model} />
            </>
        );
    }
);

export { You };
