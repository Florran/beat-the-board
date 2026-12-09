export function BlockedUsersView(props) {
    function blockedRowCB(user) {
        function unblockACB() {
            props.onUnblock(user);
        }

        return (
            <div key={user.username} className="between">
                <div className="row">
                    <div className="avatar">{user.username.slice(0, 2).toUpperCase()}</div>
                    <div className="t2">{user.username}</div>
                </div>
                <button className="pill sm" onClick={unblockACB}>Unblock</button>
            </div>
        );
    }

    return (
        <div className="col">
            <div className="label">Blocked ({props.blocked.length})</div>
            <div className="card col">{props.blocked.map(blockedRowCB)}</div>
        </div>
    );
}