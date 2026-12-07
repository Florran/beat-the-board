import { Meetup } from "./MeetupPresenter";
import { observer } from "mobx-react-lite";
import { Nav } from "./NavPresenter";
import { createHashRouter, RouterProvider } from "react-router-dom";
import { Home } from "./HomePresenter";

// TODO:
// - change static divs to actual custom components when they are available
function createRouter(model) {
  return createHashRouter([
    { path: "/", element: <Home model={model} /> },
    { path: "/meetup", element: <Meetup model={model} /> },
    { path: "/new", element: <div>New meetup</div> },
    { path: "/you", element: <div>You</div> }
  ]);
}

const ReactRoot = observer(
  function ReactRoot(props) {
    return (
      <div className="shell">
        <div className="shellMain">
          <RouterProvider router={createRouter(props.model)} />
        </div>
        <Nav model={props.model} />
      </div>
    )
  }
)

export { ReactRoot }
