export function SectionView(props) {
    function toggleACB() {
        props.onToggle();
    }

    return (
        <div className="card col">
            <div className="between sectionHeader" onClick={toggleACB}>
                <div className="label">{props.title} ({props.count})</div>
                <span className="sub">{props.open ? "▾" : "▸"}</span>
            </div>
            {props.controls}
            {props.open ? props.children : props.preview}
        </div>
    );
}