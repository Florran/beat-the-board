export function SectionView(props) {
    function toggleACB() {
        props.onToggle();
    }

    function showMoreACB() {
        props.onShowMore();
    }

    function showLessACB() {
        props.onShowLess();
    }

    return (
        <div className="col">
            <div className="between sectionHeader" onClick={toggleACB}>
                <div className="label">{props.title} ({props.count})</div>
                <span className="sub">{props.open ? "▾" : "▸"}</span>
            </div>
            {props.controls}
            {props.open ? props.children : props.preview}
            {(props.canShowMore || props.canShowLess) && (
                <div className="row">
                    {props.canShowMore && (
                        <button className="pill sm" onClick={showMoreACB}>Show more</button>
                    )}
                    {props.canShowLess && (
                        <button className="pill sm" onClick={showLessACB}>Show less</button>
                    )}
                </div>
            )}
        </div>
    );
}