import { model } from "./BtbModel";
import { observable, configure } from "mobx";

// "observed" (default): All state that is observed somewhere needs to be changed through actions.
// This is the default, and the recommended strictness mode in non-trivial applications.
// https://mobx.js.org/configuration.html#enforceactions
configure({ enforceActions: "observed" });
export const reactiveModel = observable(model);

// Makes the model available in the browser console as "myModel"
// used only as debugging
window.myModel = reactiveModel; // TODO: remove this before prod
