import { Meetup } from "./MeetupPresenter";
import { observer } from "mobx-react-lite";
import { Nav } from "./NavPresenter";
import { createHashRouter, RouterProvider } from "react-router-dom";
import { Home } from "./HomePresenter";
import { You } from "./YouPresenter";
import { NewMeetup } from "./NewMeetupPresenter";
import { FriendProfile } from "./FriendProfilePresenter";
import { Route } from "./RoutePresenter";

// TODO:
// - change static divs to actual custom components when they are available
function createRouter(model) {
  return createHashRouter([
    { path: "/", element: <Home model={model} /> },
    { path: "/meetup", element: <Meetup model={model} /> },
    { path: "/new", element: <NewMeetup model={model} /> },
    { path: "/you", element: <You model={model} /> },
    { path: "/friend", element: <FriendProfile model={model} /> },
    { path: "/route", element: <Route model={model} /> },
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
