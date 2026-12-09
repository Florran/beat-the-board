import { Star } from "lucide-react";

export function FriendRankingView(props) {
    function byRepCB(a, b) {
        return b.rep - a.rep;
    }

    function friendRowCB(friend, index) {
        function selectACB() {
            if (friend.isMe) return;
            props.onSelect(friend);
            window.location.hash = "#/friend";
        }

        return (
            <div key={friend.username} className="between" onClick={selectACB}>
                <div className="row">
                    <span className="sub">{index + 1}</span>
                    <div className={friend.isMe ? "avatar me" : "avatar"}>
                        {friend.username.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="t2">{friend.isMe ? "You" : friend.username}</div>
                </div>
                <span className="pill sm"><Star size={14} className="star" /> {friend.rep}</span>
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
