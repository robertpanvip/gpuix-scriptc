/// <reference path="../ffi-declarations.d.ts" />

/*
 * Native FFI backend for @ts-pan/native.
 *
 * Implements the PanRenderer protocol used by @ts-pan/react on top of
 * scriptc's static outbound FFI. Every call below directly invokes a
 * signature-only `declare function` from native-ffi/index.d.ts, which scriptc
 * lowers to a direct C ABI call at link time via --ffi. No Node.js, no
 * Node-API, no createRequire, no process.dlopen.
 */

const MAX_DESTROYED_IDS = 1024;
const MAX_STRING_BYTES = 65536;

export interface FfiWindowOptions {
  title?: string;
  width?: number;
  height?: number;
  minWidth?: number;
  minHeight?: number;
  resizable?: boolean;
  fullscreen?: boolean;
  transparent?: boolean;
  titlebarTransparent?: boolean;
  windowBackground?: string;
  [key: string]: unknown;
}

export interface FfiWindowSize {
  width: number;
  height: number;
}

export interface FfiEdgeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface FfiWindowInsets {
  safeArea: FfiEdgeInsets;
  ime: FfiEdgeInsets;
  effective: FfiEdgeInsets;
}

export type FfiEventPayload = import("../index.js").EventPayload;
export type FfiEventModifiers = import("../index.js").EventModifiers;
export type FfiNotificationOptions = import("../index.js").NotificationOptions;

export type FfiEventCallback = (err: Error | null, event: FfiEventPayload) => unknown;

function checkStatus(status: number, label: string): void {
  if (status !== 0) {
    throw new Error(`GPUI FFI ${label} failed with status ${status}`);
  }
}

function readBytes(out: Uint8Array, length: number): Uint8Array {
  const result = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    result[i] = out[i];
  }
  return result;
}

function decodeUtf8(bytes: Uint8Array): string {
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("utf8");
}

function encodeUtf8(text: string): Uint8Array {
  return new Uint8Array(Buffer.from(text, "utf8"));
}

function readU32Le(bytes: Uint8Array, offset: number): number {
  return (
    bytes[offset] |
    (bytes[offset + 1] << 8) |
    (bytes[offset + 2] << 16) |
    (bytes[offset + 3] << 24)
  );
}

function readU64Le(bytes: Uint8Array, offset: number): number {
  const lo = readU32Le(bytes, offset);
  const hi = readU32Le(bytes, offset + 4);
  return hi * 4294967296 + lo;
}

function makeF64View(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

let currentEventCallback: FfiEventCallback | null = null;
const eventTrampoline = (eventJson: string): void => {
  const cb = currentEventCallback;
  if (cb === null) return;
  try {
    const payload = JSON.parse(eventJson) as FfiEventPayload;
    cb(null, payload);
  } catch (err) {
    cb(err instanceof Error ? err : new Error(String(err)), {
      elementId: 0,
      eventType: "error",
    });
  }
};

let currentFrameWakeCallback: (() => void) | null = null;
const frameWakeTrampoline = (): void => {
  const cb = currentFrameWakeCallback;
  if (cb !== null) cb();
};

/**
 * Drop-in replacement for `new PanRenderer(eventCallback)` backed by C ABI.
 */
export class FfiPanRenderer {
  private handle: bigint;
  private initialized: boolean;
  private wakeEnabled: boolean;

  constructor(eventCallback?: FfiEventCallback | null) {
    this.handle = panFfiCreate();
    if (this.handle === 0n) {
      throw new Error("GPUI FFI renderer could not be created");
    }
    this.initialized = false;
    this.wakeEnabled = false;
    currentEventCallback = eventCallback ?? null;
    if (eventCallback) {
      panFfiSetEventCallback(eventTrampoline);
    }
  }

  destroy(): void {
    // Release retained foreign callbacks only after queued deliveries have
    // drained; releasing before the event loop runs discards in-flight events.
    if (this.wakeEnabled) {
      panFfiClearFrameWakeCallback(frameWakeTrampoline);
      this.wakeEnabled = false;
    }
    if (currentEventCallback !== null) {
      panFfiClearEventCallback(eventTrampoline);
      currentEventCallback = null;
    }
    panFfiDestroy(this.handle);
    this.initialized = false;
  }

  init(options?: FfiWindowOptions | null): void {
    const json = JSON.stringify(options === undefined ? null : options);
    checkStatus(panFfiInit(this.handle, json), "init");
    this.initialized = true;
  }

  applyBatch(json: string): number[] {
    const out = new Uint8Array(MAX_DESTROYED_IDS * 4);
    const count = panFfiApplyBatch(this.handle, json, out);
    if (count < 0) {
      throw new Error(`GPUI FFI applyBatch failed with status ${count}`);
    }
    const ids: number[] = [];
    for (let i = 0; i < count; i++) {
      ids.push(readU32Le(out, i * 4));
    }
    return ids;
  }

  tick(): boolean {
    const status = panFfiTick(this.handle);
    if (status < 0) {
      throw new Error(`GPUI FFI tick failed with status ${status}`);
    }
    return status === 1;
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  requiresTick(): boolean {
    return panFfiRequiresTick(this.handle);
  }

  setFrameWakeCallback(callback?: (() => void) | null): boolean {
    if (callback) {
      currentFrameWakeCallback = callback;
      const ok = panFfiSetFrameWakeCallback(frameWakeTrampoline);
      this.wakeEnabled = ok;
      return ok;
    }
    if (this.wakeEnabled) {
      panFfiClearFrameWakeCallback(frameWakeTrampoline);
      this.wakeEnabled = false;
    }
    currentFrameWakeCallback = null;
    return false;
  }

  getWindowSize(_forceRender?: boolean | null): FfiWindowSize {
    const out = new Uint8Array(16);
    const n = panFfiGetWindowSize(this.handle, out);
    if (n < 16) throw new Error(`GPUI FFI getWindowSize failed with status ${n}`);
    const view = makeF64View(out);
    return { width: view.getFloat64(0, true), height: view.getFloat64(8, true) };
  }

  getWindowInsets(): FfiWindowInsets {
    const out = new Uint8Array(64);
    const n = panFfiGetWindowInsets(this.handle, out);
    if (n < 64) throw new Error(`GPUI FFI getWindowInsets failed with status ${n}`);
    const view = makeF64View(out);
    return {
      safeArea: {
        top: view.getFloat64(0, true),
        right: view.getFloat64(8, true),
        bottom: view.getFloat64(16, true),
        left: view.getFloat64(24, true),
      },
      ime: {
        top: view.getFloat64(32, true),
        right: view.getFloat64(40, true),
        bottom: view.getFloat64(48, true),
        left: view.getFloat64(56, true),
      },
      effective: {
        top: view.getFloat64(0, true) + view.getFloat64(32, true),
        right: view.getFloat64(8, true) + view.getFloat64(40, true),
        bottom: view.getFloat64(16, true) + view.getFloat64(48, true),
        left: view.getFloat64(24, true) + view.getFloat64(56, true),
      },
    };
  }

  setWindowTitle(title: string): void {
    checkStatus(panFfiSetWindowTitle(this.handle, title), "setWindowTitle");
  }

  resizeWindow(width: number, height: number): void {
    checkStatus(panFfiResizeWindow(this.handle, width, height), "resizeWindow");
  }

  activateWindow(): void {
    checkStatus(panFfiActivateWindow(this.handle), "activateWindow");
  }

  minimizeWindow(): void {
    checkStatus(panFfiMinimizeWindow(this.handle), "minimizeWindow");
  }

  zoomWindow(): void {
    checkStatus(panFfiZoomWindow(this.handle), "zoomWindow");
  }

  toggleFullscreen(): void {
    checkStatus(panFfiToggleFullscreen(this.handle), "toggleFullscreen");
  }

  isFullscreen(): boolean {
    const v = panFfiIsFullscreen(this.handle);
    if (v < 0) throw new Error(`GPUI FFI isFullscreen failed with status ${v}`);
    return v === 1;
  }

  focusElement(elementId: number): void {
    checkStatus(panFfiFocusElement(this.handle, BigInt(Math.trunc(elementId))), "focusElement");
  }

  getFocusedElementId(): number | null {
    const out = new Uint8Array(8);
    const n = panFfiGetFocusedElementId(this.handle, out);
    if (n < 0) throw new Error(`GPUI FFI getFocusedElementId failed with status ${n}`);
    return n === 8 ? readU64Le(out, 0) : null;
  }

  focusNext(): void {
    checkStatus(panFfiFocusNext(this.handle), "focusNext");
  }

  focusPrevious(): void {
    checkStatus(panFfiFocusPrevious(this.handle), "focusPrevious");
  }

  blur(): void {
    checkStatus(panFfiBlur(this.handle), "blur");
  }

  setWindowKeyEvents(keyDown: boolean, keyUp: boolean, eventId: number): void {
    checkStatus(
      panFfiSetWindowKeyEvents(this.handle, keyDown, keyUp, BigInt(Math.trunc(eventId))),
      "setWindowKeyEvents"
    );
  }

  setWindowSelectionChange(enabled: boolean, eventId: number): void {
    checkStatus(
      panFfiSetWindowSelectionChange(this.handle, enabled, BigInt(Math.trunc(eventId))),
      "setWindowSelectionChange"
    );
  }

  writeToClipboard(text: string): void {
    checkStatus(panFfiWriteClipboard(this.handle, text), "writeToClipboard");
  }

  readFromClipboard(): string | null {
    const out = new Uint8Array(MAX_STRING_BYTES);
    const n = panFfiReadClipboard(this.handle, out);
    if (n < 0) throw new Error(`GPUI FFI readFromClipboard failed with status ${n}`);
    return n === 0 ? null : decodeUtf8(readBytes(out, n));
  }

  getSelectedText(): string | null {
    const out = new Uint8Array(MAX_STRING_BYTES);
    const n = panFfiGetSelectedText(this.handle, out);
    if (n < 0) throw new Error(`GPUI FFI getSelectedText failed with status ${n}`);
    return n === 0 ? null : decodeUtf8(readBytes(out, n));
  }

  clearSelection(): void {
    checkStatus(panFfiClearSelection(this.handle), "clearSelection");
  }

  notify(options: FfiNotificationOptions): void {
    checkStatus(panFfiNotify(this.handle, JSON.stringify(options)), "notify");
  }

  dismissNotification(tag: string): void {
    checkStatus(panFfiDismissNotification(this.handle, tag), "dismissNotification");
  }

  /** Poll-based event fallback for platforms without foreign-thread callbacks. */
  pollEvent(): FfiEventPayload | null {
    const out = new Uint8Array(4096);
    const n = panFfiPollEvent(this.handle, out);
    if (n <= 0) return null;
    return JSON.parse(decodeUtf8(readBytes(out, n))) as FfiEventPayload;
  }
}

/** Create a renderer compatible with createNativeRenderer()'s constructor shape. */
export function createFfiRenderer(
  eventCallback?: FfiEventCallback | null
): FfiPanRenderer {
  return new FfiPanRenderer(eventCallback);
}

/* Drop-in names for the napi-rs `@ts-pan/native` entry point. */
export { FfiPanRenderer as PanRenderer };
export type {
  FfiEventPayload as EventPayload,
  FfiEventModifiers as EventModifiers,
  FfiWindowOptions as WindowOptions,
  FfiWindowSize as WindowSize,
};
export function isTerminal(): boolean {
  return panFfiIsTerminal();
}
