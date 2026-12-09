export function FriendRankingView(props) {
    function friendRowCB(friend, index) {
        function selectACB() {
            if (friend.isMe) return;
            props.onSelect(friend);
            window.location.hash = "#/friend";
        }

        return (
            <div key={friend.username} className="between" onClick={selectACB}>
                <div className="row">
                    {props.ranked && <span className="sub rank">{index + 1}</span>}
                    <div className={friend.isMe ? "avatar me" : "avatar"}>
                        {friend.username.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="t2">{friend.isMe ? "You" : friend.username}</div>
                </div>
                <span className="pill sm">⭐ {friend.rep}</span>
            </div>
        );
    }

    return (
        <div className="col">
            <div className="card col">{props.friends.map(friendRowCB)}</div>
        </div>
    );
}