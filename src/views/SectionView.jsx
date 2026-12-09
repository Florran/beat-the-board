export function SectionView(props) {
    function toggleACB() {
        props.onToggle();
    }

    return (
        <div className="col">
            <div className="between" onClick={toggleACB}>
                <div className="label">{props.title} ({props.count})</div>
                <span className="sub">{props.open ? "▾" : "▸"}</span>
            </div>
            {props.open ? props.children : props.preview}
            {props.preview && (
                <button className="pill sm" onClick={toggleACB}>
                    {props.open ? "Show less" : "Show all"}
                </button>
            )}
        </div>
    );
}