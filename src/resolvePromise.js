import { runInAction } from "mobx";

// This is based on code from the lab, modified to utilize runInAction for MobX actions
export function resolvePromise(prms, promiseState) {
  promiseState.promise = prms
  promiseState.data = null
  promiseState.error = null

  if (!prms) return;

  prms.then(resolvedACB).catch(rejectedACB)

  // Follows the runInAction examples from mobx: https://mobx.js.org/actions.html
  function resolvedACB(d) {
    if (promiseState.promise === prms) {
      runInAction(() => { promiseState.data = d }) // This could also be a ACB function
    }
  }

  function rejectedACB(e) {
    if (promiseState.promise === prms) {
      runInAction(() => { promiseState.error = e }) // This could also be a ACB function
    }
  }
}
