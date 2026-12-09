export function FriendFilterView(props) {
    function textChangeACB(evt) {
        props.onTextChange(evt.target.value);
    }

    function recentACB() {
        props.onSort("recent");
    }

    function leaderboardACB() {
        props.onSort("rep");
    }

    return (
        <div className="col">
            <input
                className="input"
                value={props.text}
                onChange={textChangeACB}
                placeholder="Search"
            />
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