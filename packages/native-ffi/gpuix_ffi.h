#ifndef GPUIX_FFI_H
#define GPUIX_FFI_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/*
 * GPUIX native FFI C ABI.
 *
 * This is the static replacement for the napi-rs `.node` addon. scriptc
 * links the archive containing these symbols directly into the executable
 * via `--ffi`; there is no Node.js, no Node-API and no runtime dlopen.
 *
 * ABI conventions (see scriptc.dev/docs/ffi):
 *   - `string` / `bytes` inbound: (const uint8_t *ptr, size_t len).
 *     UTF-8 / raw bytes are length-delimited and NOT NUL-terminated.
 *   - `mutable-bytes`: (uint8_t *ptr, size_t len), borrowed writable span.
 *     Native code must never retain or free it.
 *   - `i32` status: 0 = OK, 1 = invalid handle, 2 = not initialized,
 *     3 = invalid input, 4 = output buffer too small, 5 = native error,
 *     -1 = unsupported platform.
 *   - Renderer handles are opaque u64 values. 0 is never a valid handle.
 */

#define GPUIX_FFI_OK 0
#define GPUIX_FFI_INVALID_HANDLE 1
#define GPUIX_FFI_NOT_INITIALIZED 2
#define GPUIX_FFI_INVALID_INPUT 3
#define GPUIX_FFI_BUFFER_TOO_SMALL 4
#define GPUIX_FFI_NATIVE_ERROR 5
#define GPUIX_FFI_UNSUPPORTED -1

/* True when stdout is an interactive terminal (kitty graphics protocol). */
bool gpuix_ffi_is_terminal(void);

/* EventPayload JSON pushed from the GPUI frame thread into scriptc. */
typedef void (*gpuix_ffi_event_callback)(
    const uint8_t *event_json, size_t event_len, void *context);

/* Display-link wakeup on macOS. */
typedef void (*gpuix_ffi_frame_wake_callback)(void *context);

uint64_t gpuix_ffi_create(void);
void gpuix_ffi_destroy(uint64_t handle);
int32_t gpuix_ffi_init(uint64_t handle, const uint8_t *options_json, size_t options_len);
int32_t gpuix_ffi_tick(uint64_t handle);
bool gpuix_ffi_requires_tick(uint64_t handle);

/*
 * Apply a JSON array of mutation tuples. Writes up to (out_len / 4)
 * destroyed element IDs as little-endian uint32_t into `out_ids`, and
 * returns the number of IDs written.
 */
int32_t gpuix_ffi_apply_batch(
    uint64_t handle,
    const uint8_t *batch_json, size_t batch_len,
    uint8_t *out_ids, size_t out_len);

/* Event callback (retained, foreign-thread invocation). */
void gpuix_ffi_set_event_callback(gpuix_ffi_event_callback cb, void *context);
void gpuix_ffi_clear_event_callback(gpuix_ffi_event_callback cb, void *context);

/* Frame wake callback (retained, foreign-thread invocation). */
bool gpuix_ffi_set_frame_wake_callback(gpuix_ffi_frame_wake_callback cb, void *context);
void gpuix_ffi_clear_frame_wake_callback(gpuix_ffi_frame_wake_callback cb, void *context);

/* Window geometry: writes two little-endian f64 values (width, height). */
int32_t gpuix_ffi_get_window_size(uint64_t handle, uint8_t *out, size_t out_len);
/* Window insets: writes eight little-endian f64 values
 * (safe_top, safe_right, safe_bottom, safe_left,
 *  ime_top, ime_right, ime_bottom, ime_left). */
int32_t gpuix_ffi_get_window_insets(uint64_t handle, uint8_t *out, size_t out_len);
int32_t gpuix_ffi_set_window_title(uint64_t handle, const uint8_t *title, size_t title_len);
int32_t gpuix_ffi_resize_window(uint64_t handle, double width, double height);
int32_t gpuix_ffi_activate_window(uint64_t handle);
int32_t gpuix_ffi_minimize_window(uint64_t handle);
int32_t gpuix_ffi_zoom_window(uint64_t handle);
int32_t gpuix_ffi_toggle_fullscreen(uint64_t handle);
/* 0 = false, 1 = true, < 0 = error. */
int32_t gpuix_ffi_is_fullscreen(uint64_t handle);

/* Focus & keyboard. */
int32_t gpuix_ffi_focus_element(uint64_t handle, uint64_t element_id);
/* Writes one little-endian u64 into `out`; returns 8 when focused, 0 when none. */
int32_t gpuix_ffi_get_focused_element_id(uint64_t handle, uint8_t *out, size_t out_len);
int32_t gpuix_ffi_focus_next(uint64_t handle);
int32_t gpuix_ffi_focus_previous(uint64_t handle);
int32_t gpuix_ffi_blur(uint64_t handle);
int32_t gpuix_ffi_set_window_key_events(
    uint64_t handle, bool key_down, bool key_up, uint64_t event_id);
int32_t gpuix_ffi_set_window_selection_change(
    uint64_t handle, bool enabled, uint64_t event_id);

/* Clipboard & selection: write UTF-8 into `out`, return byte length (0 = empty). */
int32_t gpuix_ffi_write_clipboard(uint64_t handle, const uint8_t *text, size_t text_len);
int32_t gpuix_ffi_read_clipboard(uint64_t handle, uint8_t *out, size_t out_len);
int32_t gpuix_ffi_get_selected_text(uint64_t handle, uint8_t *out, size_t out_len);
int32_t gpuix_ffi_clear_selection(uint64_t handle);

/* Notifications & polling fallback for platforms without foreign callbacks. */
int32_t gpuix_ffi_notify(uint64_t handle, const uint8_t *options_json, size_t options_len);
int32_t gpuix_ffi_dismiss_notification(uint64_t handle, const uint8_t *tag, size_t tag_len);
int32_t gpuix_ffi_poll_event(uint64_t handle, uint8_t *out, size_t out_len);

/* Test helper (not exported in the production manifest): emit an event now. */
void gpuix_ffi_emit_event(const uint8_t *event_json, size_t event_len);

#ifdef __cplusplus
}
#endif

#endif
