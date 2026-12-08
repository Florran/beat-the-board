export function SentRequestsView(props) {
    function sentRowCB(user) {
        function cancelACB() {
            props.onCancel(user);
        }

        return (
            <div key={user.username} className="between">
                <div className="row">
                    <div className="avatar">{user.username.slice(0, 2).toUpperCase()}</div>
                    <div>
                        <div className="t2">{user.username}</div>
                        <div className="sub">Waiting for answer</div>
                    </div>
                </div>
                <button className="pill sm" onClick={cancelACB}>Cancel</button>
            </div>
        );
    }

    return (
        <div className="col">
            <div className="label">Pending ({props.sent.length})</div>
            <div className="card col">{props.sent.map(sentRowCB)}</div>
        </div>
    );
}