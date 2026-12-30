/*
 * Signature-only declarations for the GPUIX native FFI.
 *
 * These declarations have no runtime body. The C ABI signature and symbol
 * mapping live in ffi.<target>.json; pass the manifest with
 * `scriptc build ... --ffi packages/native-ffi/ffi.<target>.json`.
 *
 * Do not import symbols from this file: scriptc matches direct calls to
 * global `declare function` declarations by name. Include this file with
 * `/// <reference path="..." />` or `/// <reference types="..." />`.
 */

declare function gpuixFfiIsTerminal(): boolean;
declare function gpuixFfiCreate(): bigint;
declare function gpuixFfiDestroy(handle: bigint): void;
declare function gpuixFfiInit(handle: bigint, optionsJson: string): number;
declare function gpuixFfiTick(handle: bigint): number;
declare function gpuixFfiRequiresTick(handle: bigint): boolean;
declare function gpuixFfiApplyBatch(
  handle: bigint,
  batchJson: string,
  outDestroyedIds: Uint8Array
): number;

declare function gpuixFfiSetEventCallback(
  callback: (eventJson: string) => void
): void;
declare function gpuixFfiClearEventCallback(
  callback: (eventJson: string) => void
): void;
declare function gpuixFfiSetFrameWakeCallback(
  callback: () => void
): boolean;
declare function gpuixFfiClearFrameWakeCallback(
  callback: () => void
): void;

declare function gpuixFfiGetWindowSize(handle: bigint, out: Uint8Array): number;
declare function gpuixFfiGetWindowInsets(handle: bigint, out: Uint8Array): number;
declare function gpuixFfiSetWindowTitle(handle: bigint, title: string): number;
declare function gpuixFfiResizeWindow(handle: bigint, width: number, height: number): number;
declare function gpuixFfiActivateWindow(handle: bigint): number;
declare function gpuixFfiMinimizeWindow(handle: bigint): number;
declare function gpuixFfiZoomWindow(handle: bigint): number;
declare function gpuixFfiToggleFullscreen(handle: bigint): number;
declare function gpuixFfiIsFullscreen(handle: bigint): number;

declare function gpuixFfiFocusElement(handle: bigint, elementId: bigint): number;
declare function gpuixFfiGetFocusedElementId(handle: bigint, out: Uint8Array): number;
declare function gpuixFfiFocusNext(handle: bigint): number;
declare function gpuixFfiFocusPrevious(handle: bigint): number;
declare function gpuixFfiBlur(handle: bigint): number;
declare function gpuixFfiSetWindowKeyEvents(
  handle: bigint,
  keyDown: boolean,
  keyUp: boolean,
  eventId: bigint
): number;
declare function gpuixFfiSetWindowSelectionChange(
  handle: bigint,
  enabled: boolean,
  eventId: bigint
): number;

declare function gpuixFfiWriteClipboard(handle: bigint, text: string): number;
declare function gpuixFfiReadClipboard(handle: bigint, out: Uint8Array): number;
declare function gpuixFfiGetSelectedText(handle: bigint, out: Uint8Array): number;
declare function gpuixFfiClearSelection(handle: bigint): number;
declare function gpuixFfiNotify(handle: bigint, optionsJson: string): number;
declare function gpuixFfiDismissNotification(handle: bigint, tag: string): number;
declare function gpuixFfiPollEvent(handle: bigint, out: Uint8Array): number;
