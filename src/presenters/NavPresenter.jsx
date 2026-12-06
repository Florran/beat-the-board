import { observer } from "mobx-react-lite"
import { NavView } from "../views/NavView"

const Nav = observer(
  function NavRenderer(props) {
    return <NavView currentPath={props.model.currentPath}></NavView>
  }
);

export { Nav };
