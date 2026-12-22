export function SentRequestsView(props) {
    function sentRowCB(user) {
        function cancelACB() {
            props.onCancel(user);
        }

        return (
            <div key={user.uid} className="between">
                <div className="row">
                    <div className="avatar">{user.username.slice(0, 2).toUpperCase()}</div>
                    <div>
                        <div className="t2">{user.username}</div>
                        <div className="sub">Waiting for answer</div>
                    </div>
                </div>
                <button className="pill sm cancelButton" onClick={cancelACB}>Cancel</button>
            </div>
        );
    }

    return (
        <div className="col">
            <div className="col">{props.sent.map(sentRowCB)}</div>
            {props.sent.length === 0 && <div className="sub">No pending requests</div>}
        </div>
    );
}