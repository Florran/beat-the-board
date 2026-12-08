export function FriendProfileView(props) {
    function removeACB() {
        props.onRemove();
    }

    function confirmACB() {
        props.onConfirmRemove();
        window.location.hash = "#/you";
    }

    function cancelACB() {
        props.onCancelRemove();
    }

    return (
        <div className="col">
            <a href="#/you" className="sub">← Back</a>
            <div className="card row">
                <div className="avatar">{props.friend.username.slice(0, 2).toUpperCase()}</div>
                <div>
                    <div className="t2">{props.friend.username}</div>
                    <div className="sub">Friend code {props.friend.friendCode}</div>
                </div>
            </div>
            <div className="card between">
                <div className="sub">Reputation</div>
                <span className="pill sm">⭐ {props.friend.rep}</span>
            </div>
            {props.confirmingRemove ? (
                <div className="card between">
                    <div className="t2">Remove {props.friend.username}?</div>
                    <div className="row">
                        <button className="pill sm on" onClick={confirmACB}>Yes</button>
                        <button className="pill sm" onClick={cancelACB}>No</button>
                    </div>
                </div>
            ) : (
                <button className="pill" onClick={removeACB}>Remove friend</button>
            )}
        </div>
    );
}