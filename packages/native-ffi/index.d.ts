/*
 * Signature-only declarations for the PAN native FFI.
 *
 * These declarations have no runtime body. The C ABI signature and symbol
 * mapping live in ffi.<target>.json; pass the manifest with
 * `scriptc build ... --ffi packages/native-ffi/ffi.<target>.json`.
 *
 * Do not import symbols from this file: scriptc matches direct calls to
 * global `declare function` declarations by name. Include this file with
 * `/// <reference path="..." />` or `/// <reference types="..." />`.
 */

declare function panFfiIsTerminal(): boolean;
declare function panFfiCreate(): bigint;
declare function panFfiDestroy(handle: bigint): void;
declare function panFfiInit(handle: bigint, optionsJson: string): number;
declare function panFfiTick(handle: bigint): number;
declare function panFfiRequiresTick(handle: bigint): boolean;
declare function panFfiApplyBatch(
  handle: bigint,
  batchJson: string,
  outDestroyedIds: Uint8Array
): number;

declare function panFfiSetEventCallback(
  callback: (eventJson: string) => void
): void;
declare function panFfiClearEventCallback(
  callback: (eventJson: string) => void
): void;
declare function panFfiSetFrameWakeCallback(
  callback: () => void
): boolean;
declare function panFfiClearFrameWakeCallback(
  callback: () => void
): void;

declare function panFfiGetWindowSize(handle: bigint, out: Uint8Array): number;
declare function panFfiGetWindowInsets(handle: bigint, out: Uint8Array): number;
declare function panFfiSetWindowTitle(handle: bigint, title: string): number;
declare function panFfiResizeWindow(handle: bigint, width: number, height: number): number;
declare function panFfiActivateWindow(handle: bigint): number;
declare function panFfiMinimizeWindow(handle: bigint): number;
declare function panFfiZoomWindow(handle: bigint): number;
declare function panFfiToggleFullscreen(handle: bigint): number;
declare function panFfiIsFullscreen(handle: bigint): number;

declare function panFfiFocusElement(handle: bigint, elementId: bigint): number;
declare function panFfiGetFocusedElementId(handle: bigint, out: Uint8Array): number;
declare function panFfiFocusNext(handle: bigint): number;
declare function panFfiFocusPrevious(handle: bigint): number;
declare function panFfiBlur(handle: bigint): number;
declare function panFfiSetWindowKeyEvents(
  handle: bigint,
  keyDown: boolean,
  keyUp: boolean,
  eventId: bigint
): number;
declare function panFfiSetWindowSelectionChange(
  handle: bigint,
  enabled: boolean,
  eventId: bigint
): number;

declare function panFfiWriteClipboard(handle: bigint, text: string): number;
declare function panFfiReadClipboard(handle: bigint, out: Uint8Array): number;
declare function panFfiGetSelectedText(handle: bigint, out: Uint8Array): number;
declare function panFfiClearSelection(handle: bigint): number;
declare function panFfiNotify(handle: bigint, optionsJson: string): number;
declare function panFfiDismissNotification(handle: bigint, tag: string): number;
declare function panFfiPollEvent(handle: bigint, out: Uint8Array): number;
