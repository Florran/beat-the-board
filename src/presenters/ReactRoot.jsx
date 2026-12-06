import { observer } from "mobx-react-lite";
import { NavView } from "../views/NavView";

// TODO:
// - create hash router

const ReactRoot = observer(
  function ReactRoot(props) {
    return (
      <div className="shell">
        <div className="shellMain"></div>
        <NavView />
      </div>
    )
  }
)

export { ReactRoot }
