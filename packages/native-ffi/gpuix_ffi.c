/*
 * GPUIX native FFI - ABI reference implementation.
 *
 * This archive can be compiled and linked on any host without GPUI, so the
 * scriptc FFI call chain can be built and verified before the Rust/GPUI
 * static library is available. It implements the exact C ABI in gpuix_ffi.h
 * and the mutation-batch protocol used by @gpuix/react -> ReactFiberConfig.
 *
 * The production implementation is src/lib.rs, which calls gpuix_native's
 * GpuixRenderer and the Zed GPUI fork through the same symbols.
 */

#include "gpuix_ffi.h"

#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

#define MAX_RENDERERS 16
#define MAX_ELEMENTS 4096
#define MAX_DESTROYED 1024
#define MAX_CLIPBOARD 65536
#define MAX_EVENT_QUEUE 64

typedef struct {
  uint64_t id;
  uint32_t parent;
  int alive;
} ElementSlot;

typedef struct {
  int used;
  int initialized;
  double width;
  double height;
  double insets[8];
  int fullscreen;
  uint64_t focused_id;
  int key_down;
  int key_up;
  uint64_t key_event_id;
  int selection_change;
  uint64_t selection_event_id;
  char title[256];
  char clipboard[MAX_CLIPBOARD];
  size_t clipboard_len;
  char selected[MAX_CLIPBOARD];
  size_t selected_len;
  uint32_t root_id;
  ElementSlot elements[MAX_ELEMENTS];
  size_t element_count;
  uint32_t destroyed[MAX_DESTROYED];
  size_t destroyed_count;
  char event_queue[MAX_EVENT_QUEUE][1024];
  size_t event_count;
} RendererState;

static RendererState g_renderers[MAX_RENDERERS];

static gpuix_ffi_event_callback g_event_cb = NULL;
static void *g_event_ctx = NULL;
static gpuix_ffi_frame_wake_callback g_wake_cb = NULL;
static void *g_wake_ctx = NULL;

static RendererState *state_of(uint64_t handle) {
  if (handle == 0 || handle > MAX_RENDERERS) return NULL;
  RendererState *s = &g_renderers[handle - 1];
  return s->used ? s : NULL;
}

static void put_u32_le(uint8_t *out, uint32_t v) {
  out[0] = (uint8_t)(v & 0xffu);
  out[1] = (uint8_t)((v >> 8) & 0xffu);
  out[2] = (uint8_t)((v >> 16) & 0xffu);
  out[3] = (uint8_t)((v >> 24) & 0xffu);
}

static void put_u64_le(uint8_t *out, uint64_t v) {
  put_u32_le(out, (uint32_t)(v & 0xffffffffu));
  put_u32_le(out + 4, (uint32_t)((v >> 32) & 0xffffffffu));
}

static void put_f64_le(uint8_t *out, double v) {
  uint64_t bits = 0;
  memcpy(&bits, &v, sizeof(bits));
  put_u64_le(out, bits);
}

static uint32_t copy_bytes(char *dst, size_t cap, const uint8_t *src, size_t len) {
  if (len >= cap) len = cap - 1;
  if (len > 0 && src != NULL) memcpy(dst, src, len);
  dst[len] = '\0';
  return (uint32_t)len;
}

/* ------------------------------------------------------------------ */
/* Minimal JSON tuple scanner for the GPUIX mutation batch protocol     */
/* ------------------------------------------------------------------ */

typedef struct {
  int kind; /* 0 = other, 1 = string, 2 = number, 3 = bool */
  char str[512];
  double num;
} Token;

static int is_space(char c) {
  return c == ' ' || c == '\t' || c == '\n' || c == '\r';
}

/* Returns the index just past the matching ']' starting at '[' at pos. */
static size_t skip_bracket(const char *buf, size_t len, size_t pos) {
  int depth = 0;
  int in_str = 0;
  int escape = 0;
  for (size_t i = pos; i < len; i++) {
    char c = buf[i];
    if (in_str) {
      if (escape) { escape = 0; continue; }
      if (c == '\\') { escape = 1; continue; }
      if (c == '"') in_str = 0;
      continue;
    }
    if (c == '"') { in_str = 1; continue; }
    if (c == '[' || c == '{') depth++;
    else if (c == ']' || c == '}') {
      depth--;
      if (depth == 0) return i + 1;
    }
  }
  return len;
}

static size_t parse_token(const char *buf, size_t len, Token *tok) {
  memset(tok, 0, sizeof(*tok));
  while (len > 0 && is_space(buf[0])) { buf++; len--; }
  if (len == 0) return 0;
  if (buf[0] == '"') {
    size_t i = 1;
    size_t o = 0;
    tok->kind = 1;
    while (i < len && o < sizeof(tok->str) - 1) {
      char c = buf[i++];
      if (c == '"') break;
      if (c == '\\' && i < len) {
        char e = buf[i++];
        if (e == 'n') c = '\n';
        else if (e == 't') c = '\t';
        else if (e == 'r') c = '\r';
        else if (e == 'u') {
          /* Skip the four hex digits; keep ASCII fallback. */
          if (i + 4 <= len) i += 4;
          continue;
        }
      }
      tok->str[o++] = c;
    }
    tok->str[o] = '\0';
    return i;
  }
  if (buf[0] == 't' || buf[0] == 'f') {
    tok->kind = 3;
    tok->num = (buf[0] == 't') ? 1.0 : 0.0;
    size_t n = (len >= 4 && buf[0] == 't') ? 4 : 5;
    size_t c = copy_bytes(tok->str, sizeof(tok->str), (const uint8_t *)buf, n);
    (void)c;
    return n < len ? n : len;
  }
  if ((buf[0] >= '0' && buf[0] <= '9') || buf[0] == '-') {
    char tmp[64];
    size_t n = 0;
    while (n < len && n < sizeof(tmp) - 1 &&
           ((buf[n] >= '0' && buf[n] <= '9') || buf[n] == '-' ||
            buf[n] == '+' || buf[n] == '.' || buf[n] == 'e' || buf[n] == 'E')) {
      tmp[n] = buf[n];
      n++;
    }
    tmp[n] = '\0';
    tok->kind = 2;
    tok->num = strtod(tmp, NULL);
    return n;
  }
  /* Object / null / other: skip balanced braces. */
  if (buf[0] == '{') return skip_bracket(buf, len, 0);
  size_t n = 0;
  while (n < len && buf[n] != ',' && buf[n] != ']' && !is_space(buf[n])) n++;
  copy_bytes(tok->str, sizeof(tok->str), (const uint8_t *)buf, n);
  return n;
}

/* Splits a single tuple body (without outer brackets) into at most 8 tokens. */
static size_t parse_tuple(const char *buf, size_t len, Token *toks, size_t max_toks) {
  size_t count = 0;
  size_t i = 0;
  int depth = 0;
  int in_str = 0;
  int escape = 0;
  size_t start = 0;
  while (i <= len && count < max_toks) {
    if (i == len || (!in_str && depth == 0 && buf[i] == ',')) {
      size_t tlen = parse_token(buf + start, i - start, &toks[count]);
      (void)tlen;
      count++;
      start = i + 1;
      if (i == len) break;
      i++;
      continue;
    }
    char c = buf[i];
    if (in_str) {
      if (escape) escape = 0;
      else if (c == '\\') escape = 1;
      else if (c == '"') in_str = 0;
    } else {
      if (c == '"') in_str = 1;
      else if (c == '{' || c == '[') depth++;
      else if (c == '}' || c == ']') depth--;
    }
    i++;
  }
  return count;
}

static ElementSlot *find_element(RendererState *s, uint64_t id) {
  for (size_t i = 0; i < s->element_count; i++) {
    if (s->elements[i].id == id) return &s->elements[i];
  }
  return NULL;
}

static void record_destroyed(RendererState *s, uint32_t id) {
  if (s->destroyed_count >= MAX_DESTROYED) return;
  s->destroyed[s->destroyed_count++] = id;
}

static void apply_batch(RendererState *s, const char *json, size_t len) {
  size_t i = 0;
  while (i < len && is_space(json[i])) i++;
  if (i >= len || json[i] != '[') return;
  i++; /* past outer '[' */
  while (i < len) {
    while (i < len && (is_space(json[i]) || json[i] == ',')) i++;
    if (i >= len || json[i] == ']') break;
    if (json[i] != '[') { i++; continue; }
    size_t end = skip_bracket(json, len, i);
    if (end <= i + 2) { i = end; continue; }
    Token toks[8];
    size_t n = parse_tuple(json + i + 1, end - i - 2, toks, 8);
    i = end;
    if (n < 2 || toks[0].kind != 1) continue;
    const char *op = toks[0].str;
    uint64_t id = toks[1].kind == 2 ? (uint64_t)toks[1].num : 0;

    if (strcmp(op, "createElement") == 0) {
      if (s->element_count < MAX_ELEMENTS && find_element(s, id) == NULL) {
        ElementSlot *e = &s->elements[s->element_count++];
        e->id = id;
        e->parent = 0;
        e->alive = 1;
      }
    } else if (strcmp(op, "destroyElement") == 0) {
      ElementSlot *e = find_element(s, id);
      if (e != NULL) {
        e->alive = 0;
        if (s->focused_id == id) s->focused_id = 0;
      }
      record_destroyed(s, (uint32_t)id);
    } else if (strcmp(op, "appendChild") == 0 || strcmp(op, "insertBefore") == 0) {
      if (n >= 3 && toks[2].kind == 2) {
        ElementSlot *child = find_element(s, (uint64_t)toks[2].num);
        if (child != NULL) child->parent = (uint32_t)id;
      }
    } else if (strcmp(op, "setRoot") == 0) {
      s->root_id = (uint32_t)id;
    } else if (strcmp(op, "setKeyboardFocusDim") == 0) {
      /* Accepted; no visual state in the reference implementation. */
    }
  }
}

/* ------------------------------------------------------------------ */
/* Public C ABI                                                        */
/* ------------------------------------------------------------------ */

bool gpuix_ffi_is_terminal(void) {
  return isatty(1) != 0;
}

uint64_t gpuix_ffi_create(void) {
  for (size_t i = 0; i < MAX_RENDERERS; i++) {
    if (!g_renderers[i].used) {
      memset(&g_renderers[i], 0, sizeof(RendererState));
      g_renderers[i].used = 1;
      g_renderers[i].width = 800.0;
      g_renderers[i].height = 600.0;
      strcpy(g_renderers[i].title, "GPUIX");
      return (uint64_t)(i + 1);
    }
  }
  return 0;
}

void gpuix_ffi_destroy(uint64_t handle) {
  RendererState *s = state_of(handle);
  if (s != NULL) {
    memset(s, 0, sizeof(*s));
  }
}

int32_t gpuix_ffi_init(uint64_t handle, const uint8_t *options_json, size_t options_len) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  if (options_json != NULL && options_len > 0) {
    Token toks[8];
    parse_tuple((const char *)options_json, options_len, toks, 8);
    (void)toks;
  }
  s->initialized = 1;
  return GPUIX_FFI_OK;
}

int32_t gpuix_ffi_tick(uint64_t handle) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  if (!s->initialized) return GPUIX_FFI_NOT_INITIALIZED;
  return 1;
}

bool gpuix_ffi_requires_tick(uint64_t handle) {
  RendererState *s = state_of(handle);
  return s != NULL && s->initialized;
}

int32_t gpuix_ffi_apply_batch(
    uint64_t handle,
    const uint8_t *batch_json, size_t batch_len,
    uint8_t *out_ids, size_t out_len) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  if (batch_json == NULL || batch_len == 0) return GPUIX_FFI_INVALID_INPUT;
  s->destroyed_count = 0;
  apply_batch(s, (const char *)batch_json, batch_len);
  size_t max = out_len / 4;
  size_t n = s->destroyed_count < max ? s->destroyed_count : max;
  for (size_t i = 0; i < n; i++) {
    put_u32_le(out_ids + i * 4, s->destroyed[i]);
  }
  return (int32_t)n;
}

void gpuix_ffi_set_event_callback(gpuix_ffi_event_callback cb, void *context) {
  g_event_cb = cb;
  g_event_ctx = context;
}

void gpuix_ffi_clear_event_callback(gpuix_ffi_event_callback cb, void *context) {
  (void)cb;
  (void)context;
  g_event_cb = NULL;
  g_event_ctx = NULL;
}

bool gpuix_ffi_set_frame_wake_callback(gpuix_ffi_frame_wake_callback cb, void *context) {
  g_wake_cb = cb;
  g_wake_ctx = context;
  return true;
}

void gpuix_ffi_clear_frame_wake_callback(gpuix_ffi_frame_wake_callback cb, void *context) {
  (void)cb;
  (void)context;
  g_wake_cb = NULL;
  g_wake_ctx = NULL;
}

int32_t gpuix_ffi_get_window_size(uint64_t handle, uint8_t *out, size_t out_len) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  if (out_len < 16) return GPUIX_FFI_BUFFER_TOO_SMALL;
  put_f64_le(out, s->width);
  put_f64_le(out + 8, s->height);
  return 16;
}

int32_t gpuix_ffi_get_window_insets(uint64_t handle, uint8_t *out, size_t out_len) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  if (out_len < 64) return GPUIX_FFI_BUFFER_TOO_SMALL;
  for (int i = 0; i < 8; i++) put_f64_le(out + (size_t)i * 8, s->insets[i]);
  return 64;
}

int32_t gpuix_ffi_set_window_title(uint64_t handle, const uint8_t *title, size_t title_len) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  copy_bytes(s->title, sizeof(s->title), title, title_len);
  return GPUIX_FFI_OK;
}

int32_t gpuix_ffi_resize_window(uint64_t handle, double width, double height) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  s->width = width;
  s->height = height;
  return GPUIX_FFI_OK;
}

int32_t gpuix_ffi_activate_window(uint64_t handle) {
  return state_of(handle) == NULL ? GPUIX_FFI_INVALID_HANDLE : GPUIX_FFI_OK;
}
int32_t gpuix_ffi_minimize_window(uint64_t handle) {
  return state_of(handle) == NULL ? GPUIX_FFI_INVALID_HANDLE : GPUIX_FFI_OK;
}
int32_t gpuix_ffi_zoom_window(uint64_t handle) {
  return state_of(handle) == NULL ? GPUIX_FFI_INVALID_HANDLE : GPUIX_FFI_OK;
}
int32_t gpuix_ffi_toggle_fullscreen(uint64_t handle) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  s->fullscreen = !s->fullscreen;
  return GPUIX_FFI_OK;
}
int32_t gpuix_ffi_is_fullscreen(uint64_t handle) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  return s->fullscreen ? 1 : 0;
}

int32_t gpuix_ffi_focus_element(uint64_t handle, uint64_t element_id) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  s->focused_id = element_id;
  return GPUIX_FFI_OK;
}
int32_t gpuix_ffi_get_focused_element_id(uint64_t handle, uint8_t *out, size_t out_len) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  if (s->focused_id == 0) return 0;
  if (out_len < 8) return GPUIX_FFI_BUFFER_TOO_SMALL;
  put_u64_le(out, s->focused_id);
  return 8;
}
int32_t gpuix_ffi_focus_next(uint64_t handle) {
  return state_of(handle) == NULL ? GPUIX_FFI_INVALID_HANDLE : GPUIX_FFI_OK;
}
int32_t gpuix_ffi_focus_previous(uint64_t handle) {
  return state_of(handle) == NULL ? GPUIX_FFI_INVALID_HANDLE : GPUIX_FFI_OK;
}
int32_t gpuix_ffi_blur(uint64_t handle) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  s->focused_id = 0;
  return GPUIX_FFI_OK;
}
int32_t gpuix_ffi_set_window_key_events(
    uint64_t handle, bool key_down, bool key_up, uint64_t event_id) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  s->key_down = key_down ? 1 : 0;
  s->key_up = key_up ? 1 : 0;
  s->key_event_id = event_id;
  return GPUIX_FFI_OK;
}
int32_t gpuix_ffi_set_window_selection_change(
    uint64_t handle, bool enabled, uint64_t event_id) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  s->selection_change = enabled ? 1 : 0;
  s->selection_event_id = event_id;
  return GPUIX_FFI_OK;
}

int32_t gpuix_ffi_write_clipboard(uint64_t handle, const uint8_t *text, size_t text_len) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  if (text_len >= sizeof(s->clipboard)) return GPUIX_FFI_BUFFER_TOO_SMALL;
  if (text_len > 0 && text != NULL) memcpy(s->clipboard, text, text_len);
  s->clipboard[text_len] = '\0';
  s->clipboard_len = text_len;
  return GPUIX_FFI_OK;
}
int32_t gpuix_ffi_read_clipboard(uint64_t handle, uint8_t *out, size_t out_len) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  if (s->clipboard_len > out_len) return GPUIX_FFI_BUFFER_TOO_SMALL;
  if (s->clipboard_len > 0) memcpy(out, s->clipboard, s->clipboard_len);
  return (int32_t)s->clipboard_len;
}
int32_t gpuix_ffi_get_selected_text(uint64_t handle, uint8_t *out, size_t out_len) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  if (s->selected_len > out_len) return GPUIX_FFI_BUFFER_TOO_SMALL;
  if (s->selected_len > 0) memcpy(out, s->selected, s->selected_len);
  return (int32_t)s->selected_len;
}
int32_t gpuix_ffi_clear_selection(uint64_t handle) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  s->selected[0] = '\0';
  s->selected_len = 0;
  return GPUIX_FFI_OK;
}
int32_t gpuix_ffi_notify(uint64_t handle, const uint8_t *options_json, size_t options_len) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  if (options_len >= sizeof(s->event_queue[0])) return GPUIX_FFI_INVALID_INPUT;
  (void)options_json;
  return GPUIX_FFI_OK;
}
int32_t gpuix_ffi_dismiss_notification(uint64_t handle, const uint8_t *tag, size_t tag_len) {
  if (state_of(handle) == NULL) return GPUIX_FFI_INVALID_HANDLE;
  (void)tag;
  (void)tag_len;
  return GPUIX_FFI_OK;
}

int32_t gpuix_ffi_poll_event(uint64_t handle, uint8_t *out, size_t out_len) {
  RendererState *s = state_of(handle);
  if (s == NULL) return GPUIX_FFI_INVALID_HANDLE;
  if (s->event_count == 0) return 0;
  const char *ev = s->event_queue[0];
  size_t n = strlen(ev);
  if (n > out_len) return GPUIX_FFI_BUFFER_TOO_SMALL;
  memcpy(out, ev, n);
  for (size_t i = 1; i < s->event_count; i++) {
    strcpy(s->event_queue[i - 1], s->event_queue[i]);
  }
  s->event_count--;
  return (int32_t)n;
}

/* Test helper (not exported in the production manifest): emit an event now. */
void gpuix_ffi_emit_event(const uint8_t *event_json, size_t event_len) {
  if (g_event_cb == NULL || event_json == NULL) return;
  char tmp[4096];
  size_t n = copy_bytes(tmp, sizeof(tmp), event_json, event_len);
  g_event_cb((const uint8_t *)tmp, n, g_event_ctx);
}
