import { X } from "lucide-react";

export function FriendFilterView(props) {
    function textChangeACB(evt) {
        props.onTextChange(evt.target.value);
    }

    function clearACB() {
        props.onTextChange("");
    }

    function recentACB() {
        props.onSort("recent");
    }

    function leaderboardACB() {
        props.onSort("rep");
    }

    return (
        <div className="col friendFilter">
            <div className="row">
                <input
                    className="input"
                    value={props.text}
                    onChange={textChangeACB}
                    placeholder="Search"
                />
                {props.text && (
                    <button className="pill sm" onClick={clearACB} aria-label="Clear search">
                        <X size={14} />
                    </button>
                )}
            </div>
            <div className="row">
                <button className={props.sortBy === "recent" ? "pill sm on" : "pill sm"} onClick={recentACB}>
                    Recent
                </button>
                <button className={props.sortBy === "rep" ? "pill sm on" : "pill sm"} onClick={leaderboardACB}>
                    Leaderboard
                </button>
            </div>
        </div>
    );
}
