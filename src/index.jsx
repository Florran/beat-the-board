import { createRoot } from "react-dom/client";
import { reactiveModel } from "./mobxReactiveModel";
import { ReactRoot } from "./presenters/ReactRoot";

createRoot(document.getElementById('root')).render(<ReactRoot model={reactiveModel}></ReactRoot>)
