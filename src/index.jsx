import { createRoot } from "react-dom/client";
import { reactiveModel } from "./mobxReactiveModel";
import { ReactRoot } from "./presenters/ReactRoot";
import "leaflet/dist/leaflet.css"
import "./style.css";

createRoot(document.getElementById('root')).render(<ReactRoot model={reactiveModel}></ReactRoot>)
