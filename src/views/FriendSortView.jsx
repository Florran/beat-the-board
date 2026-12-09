export function FriendSortView(props) {
    function recentACB() {
        props.onSort("recent");
    }

    function leaderboardACB() {
        props.onSort("rep");
    }

    return (
        <div className="row">
            <button className={props.sortBy === "recent" ? "pill sm on" : "pill sm"} onClick={recentACB}>
                Recent
            </button>
            <button className={props.sortBy === "rep" ? "pill sm on" : "pill sm"} onClick={leaderboardACB}>
                Leaderboard
            </button>
        </div>
    );
}