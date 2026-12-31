import { requestPostPaintCallback } from "./ReactFiberConfig";
let postPaintCallbackScheduled = false;
let callbacks: Array<(endTime: number) => void> = [];
export function schedulePostPaintCallback(callback: (endTime: number) => void) {
  callbacks.push(callback);
  if (!postPaintCallbackScheduled) {
    postPaintCallbackScheduled = true;
    requestPostPaintCallback((endTime: number) => {
      for (let i = 0; i < callbacks.length; i++) {
        callbacks[i](endTime);
      }
      postPaintCallbackScheduled = false;
      callbacks = [];
    });
  }
}