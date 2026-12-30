/**
 * Static scriptc target for `@ts-pan/native/runtime`.
 *
 * Same frame loop and event dispatch as `dist/runtime.js`, but bound to the
 * C-ABI FFI renderer instead of the Node/napi-rs backend, and without the
 * Node-only automation stack.
 */

import { createFfiRenderer } from "./ffi.js";
import { createRendererState } from "./renderer-state.js";
import { App } from "./scriptc-automation.js";
import type { LiveAutomationRenderer } from "./scriptc-automation.js";

export interface FrameLoopOptions {
  onError?: (error: unknown) => void;
  onEvent?: (event: any) => void;
  onTerminated?: () => void;
  frameMs?: number;
}

const DEFAULT_FRAME_MS = 8;
const FRAME_WAKE_FALLBACK_MS = 100;

export function createNativeRenderer(options: FrameLoopOptions = {}) {
  const renderer = createFfiRenderer((error: any, event: any) => {
    if (error) {
      options.onError?.(error);
      return;
    }
    try {
      const state = createRendererState(renderer as any);
      if (state.dispatch(event)) {
        options.onEvent?.(event);
      }
    } catch (dispatchError) {
      options.onError?.(dispatchError);
    }
  });
  return renderer;
}

export function startFrameLoop(
  renderer: any,
  options: FrameLoopOptions = {}
): { stop: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (frameWake) renderer.setFrameWakeCallback?.(null);
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  const loop = () => {
    if (stopped) return;
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    const started = performance.now();
    // `init()` opens the GPUI window on a background thread; `requiresTick()`
    // is false until the first render marks window_ready. Keep polling so the
    // frame-wake callback is registered before the window becomes ready.
    let running = true;
    try {
      if (renderer.requiresTick()) running = renderer.tick();
    } catch (error) {
      options.onError?.(error);
    }
    if (running === false && renderer.requiresTick()) {
      stop();
      options.onTerminated?.();
      return;
    }
    if (stopped) return;
    const delay = frameWake
      ? FRAME_WAKE_FALLBACK_MS
      : Math.max(0, (options.frameMs ?? DEFAULT_FRAME_MS) - (performance.now() - started));
    timer = setTimeout(loop, delay);
  };
  const frameWake =
    options.frameMs === undefined &&
    renderer.setFrameWakeCallback?.(loop) === true;
  loop();
  return { stop };
}

export function enableAutomation(_renderer: LiveAutomationRenderer): void {
  // Node-only automation protocol is unavailable in static scriptc programs.
}

export function installBrowserAutomation(
  _renderer: LiveAutomationRenderer,
  existing?: App
): App {
  return existing ?? new App();
}
