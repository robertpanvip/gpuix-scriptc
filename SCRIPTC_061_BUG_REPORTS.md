# ScriptC 0.6.1 Bug 报告（待提交至 vercel-labs/scriptc）

> 当前 `github.com` 凭据（robertpanvip）受 `vercel-labs` 组织的 OAuth App 访问限制，`gh issue create` 在创建 issue 时被 `createIssue` 拒绝（GraphQL: OAuth App access restrictions）。以下 7 份报告均已在 scriptc 0.6.1 / Linux x64 上以最小样例实测复现，可直接粘贴提交；若换用有该组织 issue 权限的凭据（或由你授权第三方 OAuth App 访问），我可以立即批量提交。

---

## Issue 1

**Title:** Multiple `try` blocks with a same-named `const binding` initialized by `require()` report SC0001 Duplicate identifier

**Body:**

### Version
scriptc 0.6.1 (Linux x64)

### Minimal reproduction

`dup.js`:

```js
function load() {
  try {
    const binding = require("./a.node");
    const bindingPackageVersion = require("./a.json").version;
    if (bindingPackageVersion !== "1.0.0") throw new Error("bad");
    return binding;
  } catch (e) {}
  try {
    const binding = require("./b.node");
    const bindingPackageVersion = require("./b.json").version;
    if (bindingPackageVersion !== "1.0.0") throw new Error("bad");
    return binding;
  } catch (e) {}
  return null;
}
console.log(load());
```

```
scriptc build dup.js -o /tmp/dup
```

### Actual
```
dup.js:3:11 - error SC0001: Duplicate identifier 'binding'.
dup.js:9:11 - error SC0001: Duplicate identifier 'binding'.
```

### Expected
Each `const binding` is block-scoped to its own `try` block. Under Node/TypeScript this is valid and compiles cleanly. Replacing `require(...)` with plain object literals (`const binding = { id: n }`) compiles fine, so the duplicate symbol appears to come from `require` lowering registering its binding in a shared scope rather than the try block.

### Context
This exact shape is emitted by NAPI-RS generated `index.js` / `index.cjs` loaders (one `try` block per target triple, ~26 blocks). Renaming the binding per block is currently required to compile such a loader.

---

## Issue 2

**Title:** Binding all parameters with `.bind()` still reports SC1090 "variadic function values stored as `() => void`"

**Body:**

### Version
scriptc 0.6.1 (Linux x64)

### Minimal reproduction

`bind.ts`:

```ts
function f(a: number, b: number, c: number, d: number, e: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number): void {
  console.log(a + q);
}
const bound: () => void = f.bind(null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16);
let cb: (() => void) | null = bound;
if (cb !== null) {
  Promise.resolve(null).then(cb);
}
```

`tsc --noEmit --strict bind.ts` succeeds.

### Actual
```
bind.ts:4:27 - error SC1090: variadic function values stored as '() => void' in a program that hands a function of that type to 'then' at bind.ts:7:30, which can call it with more than the 0 arguments the type names (the stored function would not receive them: store a function that names the arguments it uses, or call it from one) are not supported yet
```

### Expected
`f.bind(null, <all 16 args>)` has zero remaining parameters and is a genuine `() => void`. It is not variadic, and no argument can be lost when passed to `Promise.then`. A 4-parameter `dispatchActionState.bind(null, fiber, queue, setPending, setState)` returning `(payload: P) => void` compiles fine, so the failure appears to be triggered by the number of bound arguments / resulting zero-arity function.

### Context
React 19's `ReactFiberWorkLoop.ts` uses `schedulePendingCommit(completeRoot.bind(null, ...16 args))`; currently it must be rewritten as a closure.

---

## Issue 3

**Title:** `coverage` reports "fully static" but `build` fails with SC3001 `partialRecordAssertion:cyclic` for `{} as T`

**Body:**

### Version
scriptc 0.6.1 (Linux x64)

### Minimal reproduction

`partial.ts`:

```ts
type Node = { value: number; children: Set<Node> | null };
const n: Node = {} as Node;
console.log(n.value);
```

```
scriptc coverage partial.ts --fail-on=blockers
scriptc build partial.ts -o /tmp/partial
```

### Actual
`coverage` succeeds and reports:
```
statements analyzed   2
compile statically    2  (100%)
fully static — all analyzed statements compile to native code.
```
`build` then fails with:
```
partial.ts:1:1 - error SC3001: the LLVM backend does not support this construct yet (partialRecordAssertion:cyclic)
  hint: this object literal leaves required properties of the asserted type unwritten, and values
  of the asserted type may be part of a reference cycle, so the object cannot be completed in place
```

### Expected
Either coverage should report the SC3001 blocker (so `--fail-on=blockers` does not green-light a program that cannot build), or the LLVM backend should accept the partial assertion when the asserted type is cyclic. The diagnostic disagreement between `coverage` and `build` is the core bug.

### Context
React 19's `ReactStartTransition.ts` and `ReactFiberHooks.ts` both use `const currentTransition: Transition = {} as Transition`, where `Transition` contains `_updatedFibers: Set<Fiber> | null` and `Fiber` references `Transition`. Writing all required fields into the literal works around it but changes runtime object shape/allocations relative to upstream React.

---

## Issue 4

**Title:** SC2002 rejects an `as unknown as` cast from a record to a callable intersection type

**Body:**

### Version
scriptc 0.6.1 (Linux x64)

### Minimal reproduction

`callable.ts`:

```ts
type Callable = ((props: Record<string, unknown>) => unknown) & {
  $$typeof: number;
  render: (props: Record<string, unknown>) => unknown;
};
function make(render: (props: Record<string, unknown>) => unknown): Callable {
  return { $$typeof: 1, render } as unknown as Callable;
}
console.log(typeof make((p) => p));
```

`tsc --noEmit --strict callable.ts` succeeds (0 errors).

### Actual
```
callable.ts:3:10 - error SC2002: record shapes must match exactly or width-coerce: expected '(unknown) => unknown', got '{ $$typeof: number; render: (unknown) => unknown }'
```

### Expected
An explicit double assertion (`as unknown as Callable`) is a TypeScript declaration that the value has the target type; it should not be rejected by a record-shape width-coercion check that applies to implicit assignments.

### Context
React 19's `forwardRef` returns `{ $$typeof: REACT_FORWARD_REF_TYPE, render }` cast to the callable `ForwardRefExoticComponent<P>`. The only current workaround is returning a function with `$$typeof`/`render` attached as properties, deviating from upstream React's object shape.

---

## Issue 5

**Title:** SC2016: recursive index signature intersected with a call signature exceeds 500000 type-mapping steps

**Body:**

### Version
scriptc 0.6.1 (Linux x64)

### Minimal reproduction

`dyn.ts`:

```ts
type DynamicValue = { [key: string]: DynamicValue; [key: symbol]: DynamicValue } &
  ((...args: Array<DynamicValue>) => DynamicValue);
const x: DynamicValue = {} as DynamicValue;
console.log(typeof x);
```

### Actual
```
dyn.ts:1:1 - error SC2016: type 'DynamicValue' cannot be compiled: mapping the types it reaches takes more than 500000 steps
```

### Expected
The recursive type has a finite (two-arm) structure: an index-signature record and a call signature. Type mapping should memoize/coinductively handle recursive type aliases rather than expanding them until exceeding the step cap. Removing the call signature (`type DynamicValue = { [key: string]: DynamicValue; [key: symbol]: DynamicValue }`) compiles without error, so the combination of recursion and the callable arm is what triggers the blowup.

---

## Issue 6

**Title:** SC1090: spread arguments in a generic function forwarding to a variadic callback

**Body:**

### Version
scriptc 0.6.1 (Linux x64)

### Minimal reproduction

`spread.ts`:

```ts
type Ref = { impl: (...args: Array<unknown>) => unknown };
function eventFn<Args, Return, F extends () => Return>(callback: F, ref: Ref): F {
  return (function inner(...args: Array<unknown>): unknown {
    return ref.impl(...args);
  } as F);
}
console.log(typeof eventFn(() => 1, { impl: (...a: Array<unknown>) => a.length }));
```

`tsc --noEmit --strict spread.ts` succeeds. A non-generic equivalent with a fixed tuple (`function f(a: number, b: number, c: number, d: number)` + `f(...[1,2,3,4])`) compiles fine on 0.6.1.

### Actual
```
spread.ts:4:21 - error SC1090: spread arguments are not supported yet (instantiating 'eventFn' with <Args, Return, () => number>)
```

### Expected
The spread target `ref.impl` has concrete type `(...args: Array<unknown>) => unknown`; the enclosing generic parameters do not affect the spread's lowering. Currently the workaround is forwarding a fixed maximum number of positional arguments (4 in React's `mountEvent` / `updateEvent`), which silently drops extra arguments at runtime.

---

## Issue 7

**Title:** Cross-layout copying of `ReactContext<T>` breaks write-through identity (SC2021 / silent copy through assertions)

**Body:**

### Version
scriptc 0.6.1 (Linux x64)

### Minimal reproduction (diagnostic path)

`ctx.ts`:

```ts
type Ctx<T> = { id: number; _currentValue: T; Provider: Ctx<T> | null };
function createContext<T>(defaultValue: T): Ctx<T> {
  const ctx: Ctx<T> = { id: 1, _currentValue: defaultValue, Provider: null };
  ctx.Provider = ctx;
  return ctx;
}
const ctx = createContext<string | null>(null);
function pushProvider(c: Ctx<unknown>, value: unknown): void {
  c._currentValue = value;
}
function read(c: Ctx<unknown>): unknown {
  return c._currentValue;
}
pushProvider(ctx, "hello");
console.log("CTX_VALUE", read(ctx));
```

### Actual
```
ctx.ts:16:14 - error SC2021: passing a 'Ctx<string | null>' to a parameter declared 'Ctx<unknown>' copies the object, and the program writes through it: the callee writes through 'c', so the write would reach only the copy
```

### Real-world consequence (silent failure)
React 19's official `ReactContext<T>` has `_currentValue: T`, `Provider: ReactContext<T> | null`, `Consumer: ReactConsumerType<T> | null`. When porting React 19 to scriptc, making `_currentValue` generic (matching upstream) and passing the context through `ReactContext<unknown>` boundaries using local assertions compiles with **0 errors** (`tsc`, `coverage` 100% static / 0 blockers, `build` 0 errors), but context values are silently lost on re-render: a dashboard with Select/Combobox/Tooltip providers throws `TooltipTrigger must be used inside Tooltip` on the first click that triggers a re-render.

Keeping `T` out of the runtime object layout (a single-layout `ReactContextBase` with `unknown` fields plus a phantom `unique symbol` carrying `T`) makes the exact same build work with zero runtime errors and identical pixels. This confirms the failure is caused by copying `Ctx<T>` across `T` instantiations rather than by any other part of the reconciler.

### Expected
A context object whose runtime identity is meaningful (provider and consumers compare by reference and read/write `_currentValue`) should preserve object identity across `Ctx<T>` / `Ctx<unknown>` assignments instead of building a fresh layout copy. At minimum, `as unknown as Ctx<unknown>` assertion sites that cross layouts should be diagnosed consistently with SC2021, so write-through loss does not fail silently only at runtime.

### Note
This is not a request to remove SC2021's copy warning for arbitrary mutable records; it is specifically about reference-identity objects parameterized by `T` where `T` does not affect the object's runtime operations, as in React 19's `ReactContext<T>`.
