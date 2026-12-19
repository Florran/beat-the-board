import { Star, X } from "lucide-react";

export function FriendRequestsView(props) {
    function requestCardCB(request) {
        function selectACB() {
            props.onSelect(request);
            window.location.hash = "#/friend";
        }

        function acceptACB() {
            props.onAccept(request);
        }

        function declineACB() {
            props.onDecline(request);
        }

        return (
            <div key={request.uid} className="between">
                <div className="row" onClick={selectACB}>
                    <div className="avatar">{request.username.slice(0, 2).toUpperCase()}</div>
                    <div>
                        <div className="t2">{request.username}</div>
                        <div className="sub">
                            <Star size={14} className="star" /> {request.rep ?? "—"}
                            {request.mutual > 0 && " · " + request.mutual + (request.mutual === 1 ? " mutual friend" : " mutual friends")}
                        </div>
                    </div>
                </div>
                <div className="row">
                    <button className="pill sm on" onClick={acceptACB}>Accept</button>
                    <button className="pill sm" onClick={declineACB}><X size={14} /></button>
                </div>
            </div>
        );
    }

    return (
        <div className="col">
            {props.requests.map(requestCardCB)}
        </div>
    );
}