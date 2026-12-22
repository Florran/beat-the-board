import { Star } from "lucide-react";

export function FriendRankingView(props) {
    function friendRowCB(friend) {
        function selectACB() {
            props.onSelect(friend);
        }

        const row = (
            <>
                <div className="row">
                    {props.ranked && <span className="sub rank">{friend.rank}</span>}
                    <div className={friend.isMe ? "avatar me" : "avatar"}>
                        {friend.username.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="t2">{friend.isMe ? "You" : friend.username}</div>
                </div>
                <span className="pill sm repPill"><Star size={14} className="star" /> {friend.rep ?? "—"}</span>
            </>
        );

        if (friend.isMe) return <div key={friend.uid} className="between">{row}</div>;
        return <a key={friend.uid} href="#/friend" className="between" onClick={selectACB}>{row}</a>;
    }

    let emptyText = props.searching ? "No friends found" : "No friends yet";
    if (props.loading) emptyText = "Loading friends…";

    return (
        <div className="col">
            <div className="col">{props.friends.map(friendRowCB)}</div>
            {props.friends.length === 0 && !props.error && <div className="sub">{emptyText}</div>}
            {props.error && <p className="sub error" role="alert">{props.error}</p>}
        </div>
    );
}
