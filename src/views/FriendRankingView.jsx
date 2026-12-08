export function FriendRankingView(props) {
    function byRepCB(a, b) {
        return b.rep - a.rep;
    }

    function friendRowCB(friend, index) {
        function removeACB() {
            props.onRemove(friend);
        }

        function confirmACB() {
            props.onConfirmRemove(friend);
        }

        function cancelACB() {
            props.onCancelRemove();
        }

        const confirming = friend.username === props.removing;

        return (
            <div key={friend.username} className="between">
                <div className="row">
                    <span className="sub">{index + 1}</span>
                    <div className={friend.isMe ? "avatar me" : "avatar"}>
                        {friend.username.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="t2">{friend.isMe ? "You" : friend.username}</div>
                </div>
                {confirming ? (
                    <div className="row">
                        <span className="sub">Remove?</span>
                        <button className="pill sm on" onClick={confirmACB}>Yes</button>
                        <button className="pill sm" onClick={cancelACB}>No</button>
                    </div>
                ) : (
                    <div className="row">
                        <span className="pill sm">⭐ {friend.rep}</span>
                        {!friend.isMe && <button className="pill sm" onClick={removeACB}>✕</button>}
                    </div>
                )}
            </div>
        );
    }
    const sorted = [...props.friends].sort(byRepCB);

    return (
        <div className="col">
            <div className="label">Friends · this week's ranking</div>
            <div className="card col">{sorted.map(friendRowCB)}</div>
        </div>
    );
}