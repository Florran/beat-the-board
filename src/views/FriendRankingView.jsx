import { Star } from "lucide-react";

export function FriendRankingView(props) {
    function friendRowCB(friend) {
        function selectACB() {
            if (friend.isMe) return;
            props.onSelect(friend);
            window.location.hash = "#/friend";
        }

        return (
            <div key={friend.uid} className="between" onClick={selectACB}>
                <div className="row">
                    {props.ranked && <span className="sub rank">{friend.rank}</span>}
                    <div className={friend.isMe ? "avatar me" : "avatar"}>
                        {friend.username.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="t2">{friend.isMe ? "You" : friend.username}</div>
                </div>
                <span className="pill sm repPill"><Star size={14} className="star" /> {friend.rep ?? "—"}</span>
            </div>
        );
    }

    return (
        <div className="col">
            <div className="col">{props.friends.map(friendRowCB)}</div>
            {props.friends.length === 0 && <div className="sub">{props.searching ? "No friends found" : "No friends yet"}</div>}
        </div>
    );
}
