// @ts-nocheck
import { NotReadyError } from "./core/error.ts";
import "./core/verdict.ts";
import "./core/core.ts";
import "./core/scheduler.ts";
import "./core/effect.ts";

// CARVE 4: `flatten` lived in boundaries.ts but is the general children
// resolver the renderers (`web`, `universal`, `solid`'s `children()`) walk
// through — not a boundary feature. Moved verbatim so the boundary carve
// measures boundaries alone.
/**
 * Resolves nested accessors and arrays in a children tree to their rendered
 * values. See the `children()` helper in solid-js for the memoized form.
 */
function flatten(r: unknown, t: unknown) {
  if (typeof r === "function" && !r.length) {
    if (t?.doNotUnwrap) return r;
    do {
      r = r();
    } while (typeof r === "function" && !r.length);
  }
  if (t?.skipNonRendered && (r == null || r === true || r === false || r === "")) return;
  if (Array.isArray(r)) {
    let e: unknown = [];
    if (flattenArray(r, e, t)) {
      return () => {
        let r: unknown = [];
        flattenArray(e, r, {
          ...t,
          doNotUnwrap: false
        });
        return r;
      };
    }
    return e;
  }
  return r;
}
function flattenArray(r: unknown, t: unknown = [], e: unknown) {
  let o: unknown = null;
  let f: unknown = false;
  for (let n: unknown = 0; n < r.length; n++) {
    try {
      let o: unknown = r[n];
      if (typeof o === "function" && !o.length) {
        if (e?.doNotUnwrap) {
          t.push(o);
          f = true;
          continue;
        }
        do {
          o = o();
        } while (typeof o === "function" && !o.length);
      }
      if (Array.isArray(o)) {
        // OR, don't overwrite: an accessor already pushed under doNotUnwrap
        // still needs the resolving wrapper even when a later sibling
        // fragment contains no functions (#3133).
        f = flattenArray(o, t, e) || f;
      } else if (e?.skipNonRendered && (o == null || o === true || o === false || o === "")) {
        // skip
      } else t.push(o);
    } catch (r: unknown) {
      if (!(r instanceof NotReadyError)) throw r;
      o = r;
    }
  }
  if (o) throw o;
  return f;
}
export { flatten };
