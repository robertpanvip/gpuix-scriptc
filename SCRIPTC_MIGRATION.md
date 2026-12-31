# PAN → Node + scriptc + TypeScript 7.1 + 原生 FFI 移植说明

本目录是 `remorses/gpuix` 的完整移植副本：去除 Bun 运行时与构建依赖，改用 Node.js + `scriptc 0.6.0` + TypeScript 7.1.2；把 `facebook/react` 官方源码转换为严格静态 TypeScript 后，按 pan 的 `hostConfig → NativeRenderer → GPUI` 路径接入 `@ts-pan/react`；并用 **scriptc 原生 FFI + C ABI 静态库** 替代 napi-rs `.node` 动态加载。

## 1. 交付结构

| 路径 | 内容 |
|---|---|
| `packages/*`、`cli`、`examples`、`example-app`、`disktree`、`website`、`hermes` | PAN 完整源码（已去 Bun） |
| `vendor/react-ts/` | React 官方源码 Flow→TS 静态化产物（185 个 `.ts` 文件），含 `CONVERSION_REPORT.md` |
| `vendor/react-ts/index.ts` | 静态版 React 入口，导出 `React`、`Reconciler`（`ReactReconciler` 工厂） |
| `vendor/react-ts/react-reconciler/src/ReactFiberConfig.ts` | GPUI 对齐的静态 hostConfig：24 个类型 + 150 个固定签名导出 + `configureHostConfig` 桥接 |
| `packages/native-ffi/` | **原生 FFI 层**：`gpuix_ffi.h`、`gpuix_ffi.c`（离线参考）、`src/lib.rs`（C ABI）、`src/retained.rs`（mutation 协议）、`src/gpui_view.rs`（开源 GPUI 桥接）、`ffi.linux-x64-gnu.json`、`index.d.ts`、`build.sh` |
| `packages/native/js/ffi.ts` | `@ts-pan/native` 的 C ABI 后端，实现 `PanRenderer` 协议并导出 `isTerminal` |
| `packages/react/scriptc/tsconfig.json` | scriptc 专用配置，通过 `paths` 把 `@ts-pan/native` 指向 FFI 后端；与 `packages/react/tsconfig.json`（tsc 类型检查 0 错误）隔离 |
| `scripts/node-compat.ts` | Bun API 的 Node/scriptc 替代层（esbuild 打包、node:http 服务、scriptc 原生编译） |

## 2. Bun 去除清单

### 2.1 依赖与脚本

- 全部 12 个 `package.json`：`typescript` → `^7.1.2`；移除 `@types/bun`、补 `@types/node`；新增 `esbuild`、`tsx`。
- `workspace:^` → `file:<相对路径>`；`bun run` → `npm run`；`bunx` → `npx`；`bun test` → `vitest run`；`bun --hot` → `scriptc run`；`bun build --compile` → `scriptc build --release --strip`。
- 删除 `bun.lock`、`website/bun.lock` 及 3 个 `bunfig.toml`；所有 `tsconfig.json` 的 `types: ["bun"]` 改为 `["node"]`。
- `bun:test` → `vitest`；`import.meta.dir` → `dirname(fileURLToPath(import.meta.url))`。

### 2.2 Bun API 映射

| 原 Bun API | 替代实现 | 涉及文件 |
|---|---|---|
| `Bun.build` (浏览器打包) | `buildBrowserBundle` → esbuild | `scripts/web.ts`、`example-app/web.ts`、`packages/solid/src/bun-plugin.ts`、`packages/solid/fixtures/consumer/build.ts` |
| `Bun.build` (AOT 编译) | `compileNative` → `scriptc build --release --strip` | `examples/compile-chat.ts` |
| `Bun.serve` | `serveHttp` / `node:http` | `scripts/web.ts`、`example-app/web.ts` |
| `Bun.file(...).text()` | `fs.promises.readFile` | `examples/compile-chat.ts` |
| `Bun.write` | `fs.promises.writeFile` | `examples/compile-chat.ts` |
| `Bun.spawnSync` | `child_process.spawnSync` | `packages/solid/src/__tests__/consumer.test.ts` |
| `Bun.gc(true)` | `globalThis.gc?.()`（Node `--expose-gc`） | `examples/mem-mount.tsx`、`examples/solid/mem-mount.tsx`、`packages/native/js/idle-gc.ts` |
| `Bun.main` / `Bun.isStandaloneExecutable` | 删除 Bun 分支，保留 Node 入口判断 | 7 个示例入口 |
| `bun` 插件注册 | esbuild `Plugin` 显式传入 | `packages/solid/src/bun-plugin.ts` |

源码中已无 Bun 专有 API 调用（仅保留迁移说明注释）。

## 3. React 官方源码静态化移植

- 来源：`facebook/react` 主分支 `packages/{react,react-reconciler,scheduler,shared}`。
- 转换工具链：采用 React 官方同款 `hermes-parser@0.36.1` 做 Hermes AST → Babel TS AST 精确转换，**175/175 Flow 文件解析成功，185 个 `.ts` 文件 0 转换失败**，完整保留类型。
- 静态化：消除 `Object.defineProperties` 动态改形状、`Reflect`、`console.createTask`、`Function.prototype.bind`、`arguments`、`new Array<unknown>`、`Object.assign` 泛型重载；拆分 union 接收者与窄→宽 shape 强转；模块级计数器封装为状态对象消除 `SC1016`；`ReactBaseClasses` 改为静态 class；`shared/assign.ts` 固定 3 参数；`scheduler` 指向本地 fork 消除 npm island。
- **TypeScript 7.1.2 类型检查：`vendor/react-ts` 0 错误**（`tsconfig.json` 排除 25 个未被 GPUI 入口引用的 server / DOM / native fork 文件）。

## 4. GPUI 接入路径（原生 FFI）

```
packages/react/src/reconciler/reconciler.ts  ReactReconciler(hostConfig)
  → vendor/react-ts/react-reconciler/src/ReactFiberReconciler.ts  export default ReactReconciler
  → configureHostConfig(hostConfig)  (48 个方法委托到 @ts-pan/react hostConfig)
  → vendor/react-ts/react-reconciler/src/ReactFiberConfig.ts  (静态默认 GPUI hostConfig)
  → container.renderer.flushMutations() / MutationRenderer
  → @ts-pan/native/host → createMutationQueue → applyBatch(JSON)
  → packages/native/js/ffi.ts  (signature-only declare function 直接调用)
  → --ffi ffi.linux-x64-gnu.json  → libgpuix_ffi.a  (C ABI 静态链接)
  → Rust #[unsafe(no_mangle)] extern "C" 适配层
  → retained tree → gpui 0.3.0 / gpui_platform 0.3.0 (crates.io 独立开源 GPUI)
```

`ReactFiberConfig.ts` 导出 24 个类型与 150 个固定签名运行时函数，未注入 hostConfig 时直接使用 `MutationRenderer` 静态实现；注入 `@ts-pan/react` 的 hostConfig 后，48 个核心方法委托到 `packages/react/src/reconciler/host-config.ts`，走真实 `hostNodeStates` → `NativeRenderer` 路径。

`packages/react/scriptc/tsconfig.json` 的 `paths` 把 `@ts-pan/native` 指向 `packages/native/js/ffi.ts`，因此经 `packages/react/scriptc/index.ts` 编译时，`@ts-pan/react` 与 `runtime.ts` 不再解析到 napi-rs 的 `packages/native/index.js`；Node 环境与原 `packages/react/tsconfig.json` 类型检查仍使用原 napi-rs 入口。静态版 React（`vendor/react-ts`）以 `vendor/react-ts/tsconfig.json` 作为独立编译单元产出 `.o`，再与 FFI 后端目标文件链接——不要混入 `@ts-pan/react` 的 TS 程序，否则 tsconfig 类型上下文差异会引入额外 blocker。

## 5. 原生 FFI 设计

scriptc 0.6.0 的官方 Native FFI 支持 `--ffi <manifest.json>`（format 1–7），把 signature-only `declare function` 直接降级为 C ABI 调用，**边界上无 JS 引擎、无运行时符号查找**；官方明确不支持运行时 `dlopen`/`dlsym`，因此 napi-rs 的 `createRequire`/`process.dlopen` 路线无法静态化。

`packages/native-ffi/` 提供完整静态替代：

| 文件 | 作用 |
|---|---|
| `gpuix_ffi.h` | 34 个 C ABI 符号：renderer 生命周期、init/tick、applyBatch、retained foreign 事件与帧唤醒 callback、窗口/焦点/剪贴板/通知/事件轮询 |
| `gpuix_ffi.c` | 离线 ABI 参考实现（`./build.sh --reference`），用于无 GPUI 平台工具链的 CI 验证调用链 |
| `Cargo.toml` | 直接依赖 crates.io 的 `gpui = "=0.3.0"`、`gpui_platform = "=0.3.0"`（`font-kit`/`wayland`/`x11`），`crate-type = ["staticlib"]`；**不依赖 `zed/` 子模块** |
| `src/lib.rs` | 35 个 `#[unsafe(no_mangle)] extern "C"` 符号，对应 `gpuix_ffi.h`；`catch_unwind` 防止 panic 跨 FFI 边界 |
| `src/retained.rs` | PAN mutation batch 协议（`createElement`/`destroyElement`/`appendChild`/`insertBefore`/`setStyle`/`setText`/`setEventListener`/`setRoot`/`setKeyboardFocusDim`/`setCustomProp`），返回 destroyed ID |
| `src/gpui_view.rs` | 开源 GPUI 应用线程、8 ms 前台命令队列、`GpuiRootView::render` 把 retained tree 构建为 GPUI `div()` 元素树，绑定鼠标事件与帧唤醒回调 |
| `ffi.linux-x64-gnu.json` | format 7 manifest，声明全部 `u64`/`i32`/`f64`/`bool`/`string`/`mutable-bytes` ABI、retained foreign callback 与 Linux 系统库 |
| `index.d.ts` | 对应的全局 `declare function` 签名（无函数体） |
| `build.sh` | `./build.sh` 构建真实开源 GPUI 静态库（56 MB）；`./build.sh --reference` 构建离线 C 参考库 |

关键点：

- `string` ABI 是 `(const uint8_t *, size_t)` 长度分隔、非 NUL 结尾；`mutable-bytes` 是调用方借出的可写 span，native 侧不得 retain/free。
- `applyBatch` 返回 destroyed element ID 数量，ID 以 little-endian `u32` 写入 `mutable-bytes`；窗口尺寸/insets/焦点 ID 同理使用固定布局二进制输出，绕过 scriptc 不支持 string/bytes 返回的限制。
- 事件回调与帧唤醒采用 `lifetime: "retained"` + `invoke: "foreign"`，由 GPUI 帧线程投递 EventPayload JSON 到 scriptc event loop；须在事件排空后再 release，否则会丢弃在途事件。
- 一个 target 对应一份 manifest 和一个静态库；跨平台分发时按 target 分别构建。

## 6. 验证结果

| 检查项 | 结果 |
|---|---|
| `npm install --allow-remote=all` | 成功，415 个包 |
| `npx tsc`（TS 7.1.2）：`packages/native`、`packages/react`、`cli`、`packages/solid` | 全部 **0 错误** |
| `npx tsc --noEmit -p scripts/tsconfig.json` | **0 错误** |
| `npx tsc --noEmit -p vendor/react-ts/tsconfig.json` | **0 错误** |
| `scriptc coverage vendor/react-ts/index.ts --coverage=reached --fail-on=blockers` | **15169 / 15169 静态（100%），0 error blocker**，退出码 0 |
| `scriptc build vendor/react-ts/index.ts --emit=obj` | **成功**，产出 5.47 MB `.o`，退出码 0 |
| `scriptc coverage packages/react/scriptc/index.ts --ffi packages/native-ffi/ffi.linux-x64-gnu.json --coverage=full --fail-on=blockers` | **0 error blocker**，退出码 0；`react`、`react-reconciler`、`@ts-pan/native`、`@ts-pan/react` 全部 static（入口为纯 re-export，故语句数为 0） |
| `scriptc build packages/react/scriptc/index.ts --ffi ... -o /tmp/pan_react_ffi_entry` | **成功**，原生可执行文件，退出码 0 |
| `npx tsc --noEmit -p packages/react/tsconfig.json` | **0 错误**（TS 7.1.2） |
| FFI 端到端验证（`FfiPanRenderer` + `libgpuix_ffi.a`） | **110 / 110 静态，0 blocker**；编译链接运行通过：init/tick、窗口尺寸、mutation batch 返回 destroyed `2,1`、焦点、剪贴板、帧唤醒回调均正确；产物含 34 个 `gpuix_ffi_*` 符号、**0 个 `napi_*`、0 个 `dlopen`**，仅依赖 libc |
| retained foreign 事件回调验证 | **41 / 41 静态，0 blocker**；native 推送 `{"type":"click","id":7}` → TS 回调输出 `event ok click` |
| `./build.sh`（真实开源 GPUI） | **成功**，产出 56 MB `libgpuix_ffi.a`，35 个 `gpuix_ffi_*` 符号；Rust 1.101.0，零 `zed/` 依赖 |
| 真实 GPUI 端到端验证（Xvfb） | **97 / 97 静态，0 blocker**；`init true true true`、真实窗口 `size 640 480` → `resizeWindow(900,600)` → `size2 900 600`、mutation batch + `GpuiRootView::render` 触发帧唤醒 `wakes 1`；产物含 35 个 `gpuix_ffi_*`、**0 个 `napi_*`、0 个 `dlopen`**，仅依赖 X11/Wayland/EGL/fontconfig/xkbcommon 与 libc |
| 真实 GPUI 事件回调验证 | **47 / 47 静态，0 blocker**；`event ok click 7`、`events 1` |

## 7. 环境前提与能力边界

### 7.1 平台工具链
- Rust ≥ **1.101.0**（`rust-toolchain.toml` 已锁定 1.101.0；`gpui-macros 0.3.0` 使用 `trim_prefix`，1.97.1 无法编译）。
- Linux 需 `libxkbcommon-x11-dev`、`libxcb1-dev`、`libwayland-dev`、`libegl1-mesa-dev`、`libfontconfig1-dev`、`libfreetype6-dev`；无显示服务器时用 `xvfb-run` 可跑通真实窗口与帧渲染（软件 EGL 会输出 `DRI3 error` 警告，不影响窗口与事件链路）。macOS 需 Xcode，Windows 需 MSVC + Windows SDK。
- 跨平台分发需为每个 target 单独构建 `.a` 与对应 manifest（当前仅提供 `ffi.linux-x64-gnu.json`）。

### 7.2 原生 FFI 的能力边界
scriptc 0.6.0 不支持 struct-by-value、owned pointer 返回、variadic 调用及 `scriptc build --lib` 的 outbound FFI；native calls 必须同步正常返回。本 ABI 通过扁平标量 + 固定布局 `mutable-bytes` + retained callback 规避了这些限制。未知平台需提供对应 target 的 `.a` 与 manifest。

### 7.3 对照参考
实测 scriptc 0.6.0 可直接静态编译 npm 版 React 19（100% 静态覆盖），但最小 reconciler 运行时会因 `Object.defineProperties` 动态改对象形状报 `TypeError: resolveUpdatePriority is not a function`。本移植通过 `ReactSharedInternalsClient` 静态对象字面量、`ReactBaseClasses` 静态 class 与 `ReactFiberConfig.ts` 固定签名导出，从源头消除了该类对象模型冲突。

### 7.4 运行时能力边界（实测结论）

**编译期静态覆盖（100%、0 blocker）不等于运行时可执行。** 用 `examples/counter.tsx`（`<App/>` → `<Counter/>`，`useState` + 事件）做完整挂载验证，编译与链接全部成功（35 MB 原生二进制、0 Node islands），但 React reconciler 在挂载阶段因 scriptc 0.6.0 的运行时对象模型限制无法渲染出组件树。逐层定位到的根因均属于 scriptc 降级语义本身，而非个别类型标注问题：

| 限制 | 实测证据 |
|---|---|
| 类型化槽位按初始化值固化，不能装 `null`，也不能从 `null` 拓宽为对象 | `ReactFiberHostContext.ts` 的 `rootInstanceStackCursor = createCursor(null)` 之后，即使把 `StackCursor.current` 声明改为 `any`，运行时仍报 `expected null \| undefined at $.current, got object`（`ReactFiberStack.ts:push`）；React Flow 源码中大量 `__DEV__ ? {} : (null: any)` 模块级槽位、`update = update.next`、`completedWork = returnFiber` 属同类 |
| `Array<any>` 存储对象引用退化为按值拷贝 | `ReactFiberConcurrentUpdates.ts` 的 `concurrentQueues` 取出后 `fiber === root.current` 为真、`queue === root.current.updateQueue.shared` 为假，导致 `queue.pending = update` 写入丢失、`processUpdateQueue` 看不到更新、整棵 fiber 树为空 |
| 函数入口按声明类型强制检查字段，拒绝 `undefined` | 生产 React 元素没有 `_debugInfo` / `_store`，即使代码路径不读取，`pushDebugInfo` 与 `reconcileChildFibersImpl` 的入口检查仍抛 `TypeError: expected array \| null at $._debugInfo, got undefined` |
| `checked-dynamic` 槽位（SC6104）与静态覆盖不一致 | `coverage --coverage=reached` 报 100% 静态、0 blocker，但 `scriptc build` 仍有 242 个 `dynamic slots`（如 `FiberRoot \| null`）；这些槽位的运行时形状检查正是上述崩溃的来源 |

上述结论已被 §7.8 推翻：这些问题的根因是**类型声明不够精确**（`any` / `unknown` / 过宽的函数形参导致 scriptc 按 schema 复制对象，以及用 `null as any` 而非 `T | null`），而不是编译器不支持 React。全部改为联合类型 + 精确类型后，`examples/counter.tsx` 已在 scriptc 上完整渲染并交互。靠放宽为 `any` 绕过检查不可行，但把每个槽位和参数写详细即可。

### 7.5 复跑 `npm run example:counter` 暴露的移植缺口（已修复）

直接运行 demo 会先命中以下几处**移植本身**与 scriptc 目标不匹配的问题，这些与编译器对象模型无关，已修复：

| 位置 | 现象 | 修复 |
|---|---|---|
| `vendor/react-ts/react/src/jsx/ReactJSXElement.ts`、`ReactProfilerTimer.ts` | 转换时把 `console.createTask` 置为 `null`，dev 路径首个 JSX 元素即 `TypeError: createTask is not a function` | 提供 no-op task（带 `run`），保持 dev 调试路径可运行 |
| `packages/native/package.json` 的 `./runtime`、`./automation` | 无 `scriptc` 条件导出，子路径解析落到 Node 版 `dist/automation/*` → `zod` → `SC8005` Node island / `localeError` 崩溃 | 新增 `packages/native/js/scriptc-runtime.ts`、`scriptc-automation.ts` 纯静态实现（C-ABI FFI + 完整帧循环，不含 zod/Node SSE；Node 侧导出不变） |
| `examples/tsconfig.json` | 子路径不在编译图，`SC2013` / `SC1090` | 补 `@ts-pan/native/runtime`、`@ts-pan/native/automation` 的 paths 映射；避免 `createRendererState(...).dispatch(...)` 链式调用 |

修复后 `scriptc coverage examples/counter.tsx --ffi packages/native-ffi/ffi.linux-x64-gnu.json --coverage=reached --fail-on=blockers` 为 **100% 静态、0 blocker**，但 `scriptc run examples/counter.tsx`（同样是静态编译后执行，无 JIT 回退）仍在模块加载阶段命中 §7.4 的 `ReactSuspenseThrottle.ts:3` null 槽位错误（该 dev-only 槽位后已在 §7.7 中随 dev 分支一并删除，运行推进到 `ReactFiberHooks.ts:103`），印证运行时限制属于编译器侧而非移植语法。

现阶段边界：

- `vendor/react-ts` 与 `packages/react/scriptc` 的**编译期**成果保留（`tsc` 0 错误、`coverage 100% / 0 blocker`、`scriptc build` 成功，含 `__DEV__` 等标志按官方构建等价替换为 `process.env.NODE_ENV !== "production"` / `false`）。
- React 应用应在 Node.js / Bun 运行时执行（napi-rs 或 Node 侧 hostConfig）；scriptc 静态编译仅用于无 React reconciler 的程序，或直接通过 `applyBatch` 驱动 Rust retained tree 的程序（§6 的 FFI 端到端验证属于此类，已验证可正常绘制与响应事件）。
- 要让 React 在 scriptc 上运行，需先修复编译器侧的对象引用语义、null 槽位拓宽与泛型调用点固化，而不是修改转换产物。

### 7.6 Solid 路线：可交互 demo 已跑通（实测结论）

Solid 1.9 不依赖 React reconciler/Fiber，实测是 scriptc 当前可行的应用路线。最小 counter（`examples/solid/counter.tsx`：点击数字从 0 → 1 → 2，原生窗口截图确认）已完整跑通：JSX → 细粒度 signal → `replaceHostText` → `applyBatch(["setText", ...])` → GPUI 重绘。

过程中定位并修复了三处**构建/配置层**问题（均非 scriptc 编译器缺陷）：

| 问题 | 根因 | 修复 |
|---|---|---|
| `solid-js` 无响应式：`createSignal` 能读写值，但 `observers` 始终为 `null` | `solid-js` 的 `exports` 中 `node` 条件指向 `dist/server.js`（SSR 无响应式实现）；scriptc 沿用了 Node 条件 | `examples/tsconfig.json` 的 `paths` 将 `solid-js` 指向客户端响应式版 `dist/solid.js` 的补丁副本，不修改 `node_modules` |
| `SC9001: TDZ global "transPending" / "setTransPending"` | `dist/solid.js` 顶层 `const [transPending, setTransPending] = createSignal(false)` 数组解构，scriptc 无法为其分配 TDZ 存储 | 预编译脚本生成 `solid-scriptc.js`，把该解构改写为三次显式赋值；`transPending` / `setTransPending` 语义不变 |
| 静态文本：`{count()}` 只求值一次，点击后 signal 更新但不触发 `replaceHostText` | scriptc 的 JSX 降级是 React 风格 `jsx(type, props)`，动态表达式立即求值；Solid 需要 `insert(el, count)` 把表达式编译成惰性 getter | 构建期用 `babel-preset-solid`（`generate: "universal", moduleName: "@ts-pan/solid"`）+ `@babel/preset-typescript` 预编译 `.tsx` → `.js`，再交给 `scriptc` |

配套改动：

- `scripts/solid-scriptc.mjs`：构建期预编译脚本（Node 仅作 Babel 构建工具，产物为纯静态原生二进制，不链接 Node island）；幂等生成 `examples/.scriptc/generated/solid-scriptc.js` 与 `.js` 入口。输出 `.js` 而非 `.ts`，避免 Babel 的 spread cache 槽 `_p$.e = ...` 在 TS 7.1 下被推断为 `undefined`（chat 示例会报 195 处 `SC0001`）。
- `examples/solid/counter.tsx`：可交互的 Solid JSX 计数器示例。
- `examples/package.json`：新增 `solid-counter` 脚本；`chat-solid` 接入预编译；所有 `scriptc run` 示例补齐 `--ffi ../packages/native-ffi/ffi.linux-x64-gnu.json`（此前漏传会导致 `panFfiCreate is not defined`）。
- `examples/solid/tsconfig.json`：`jsx: preserve` 改为 `react-jsx`（scriptc 不支持 `preserve`）。
- `examples/tsconfig.json`：补 `solid-js`、`solid-js/universal`、`solid-js/store` 的 paths 映射。

验证结果：

- `node scripts/solid-scriptc.mjs examples/solid/counter.tsx` → `scriptc coverage examples/.scriptc/generated/counter.js --ffi ... --coverage=reached --fail-on=blockers`：100% 静态、0 blocker。
- `scriptc build examples/.scriptc/generated/counter.js --ffi ...` → Xvfb + xdotool 点击两次，日志出现 `setText 3 "1"` / `setText 3 "2"`，窗口截图数字由 0 → 1 → 2。
- `examples/solid/chat.tsx` 预编译后 `coverage --coverage=reached` 为 2684/2685 静态；剩余 1 处为图标字符串常量的 `SC1090`（该示例自身的语法边界，与 Solid 链路无关）。

注意：Solid 2.0（`@solidjs/signals`）尚未验证；建议先以 Solid 1.9 + 上述预编译链路作为稳定基线，再逐一探针 2.0 的严格 TS 与 store/Proxy 行为。

### 7.7 彻底删除 React dev 分支（生产专用构建）

按"不需要 dev"的要求，把 `vendor/react-ts` 中所有 `(process.env.NODE_ENV !== "production")` 判定静态折叠为 `false` 并消除死分支：

- 70 个文件、541 处折叠，覆盖 550 处 `NODE_ENV` 判定；折叠后 `vendor/react-ts` 中 `process.env.NODE_ENV` 残留 **0 处**，不再需要 `--define` 编译标志。
- 折叠规则：把 `if (false)` 分支删除并保留 `else` 块、`if (true)` 保留 `then` 块、三元/逻辑短路按常量求值，迭代至不动点；`else if` 链的空分支补 `{}` 以保持语法合法。
- 顺带清理折叠后遗留的两处 dev-only 死代码：`ReactChildFiber.ts` 的 `pushDebugInfo`（`Array.concat` 无 scriptc lowering）、`ReactSuspenseThrottle.ts` 的 `didWarnAboutInvalidThrottle: Set<string> = null as any`（模块加载时即触发 null 槽位错误）。

验证：`npx tsc --noEmit -p vendor/react-ts/tsconfig.json` **0 错误**；`scriptc coverage examples/counter.tsx --ffi ... --coverage=reached --fail-on=blockers` **11020/11021 静态、0 blocker**；`scriptc build examples/counter.tsx --ffi ...` **编译链接成功**。

但 `examples/counter.tsx` 运行时仍在模块加载阶段崩溃，这次落在 `ReactFiberHooks.ts:103` 的 `let currentlyRenderingFiber: Fiber = null as any`：`null is not representable in a '{ ... Fiber ... }' slot`。同类的生产路径 null 槽位共有 16 处（`ReactFiberWorkLoop.ts` 的 `pendingEffectsRoot`、`pendingFinishedWork` 等），与 dev 分支无关，属于 §7.4 的编译器对象模型限制；删除 dev 分支只能消除 dev-only 死代码，不能绕过生产 reconciler 对 null 槽位的需求。

### 7.8 联合类型 + 精确类型：React 19 counter 真正跑通（实测结论）

按"直接改成联合类型、不要 `any`、把类型写详细"的思路逐层修复后，`examples/counter.tsx` 在真实 GPUI 窗口上完成渲染与交互（点击两次 `+`，数字 `0 → 2`），零运行时异常。

核心发现（最小探针可复现）：

1. **槽位初始化为 `null` 且声明为 `T` / `any` 会固化为 `null` 槽位**；改为 `T | null` 联合类型后可保存对象。涉及 16 处生产路径 null 槽位（`currentlyRenderingFiber: Fiber | null`、`pendingEffectsRoot: FiberRoot | null`、`pendingFinishedWork: Fiber | null`、`StackCursor.current: T | null` 等）。
2. **scriptc 在函数调用边界与宽化形参上按 schema 复制对象**：`Shared → Queue` 的调用 `inside true / outside false`；`unknown` / `any` 槽位每次读取也可能得到副本。这是"状态写入丢失、树为空"的真正原因，**与 `Reflect` 无关**（`vendor/react-ts` 仅剩 1 条注释；`renderer.ts` 的 `Reflect.set/deleteProperty` 已换成 `declare global` 严格属性；`renderer-state.ts` 的 Symbol 键 `Reflect.set` 实测可用）。
3. **联合类型 + 类型收窄是正确手段，但多成员联合的字段读取仍会触发 checked-dynamic 复制**：例如 `Fiber.updateQueue: UpdateQueue<unknown> | OffscreenQueue | RetryQueue | null` 读出 `.shared` 得到副本。解法是给 `Fiber` 增加精确类型字段 `updateQueueState: UpdateQueue<unknown> | null` 与 `updateQueueShared: SharedQueue<unknown> | null`，并让 `initializeUpdateQueue` 用单一 `SharedQueue<unknown>` 初始化三者，消除所有 layout conversion。
4. **dev 分支折叠脚本的一个系统性缺陷**：把 `dispatchSetState.bind(null, currentlyRenderingFiber, queue)` 折叠为 `() => dispatchSetState(currentlyRenderingFiber, queue)`，既丢失 mount 时的 fiber 捕获，也丢失 action 参数。已修回在 mount/update 时捕获 `const fiber = currentlyRenderingFiber` 并传递 action 的严格类型箭头函数（6 处）。

主要改动：

| 文件 | 改动 |
|---|---|
| `ReactInternalTypes.ts` / `ReactFiber.ts` | null 槽位改联合类型；`Fiber` 增加 `updateQueueState`、`updateQueueShared` 精确字段并在 `createFiber` / `createWorkInProgress` 同步 |
| `ReactFiberClassUpdateQueue.ts` | `initializeUpdateQueue` 统一单一 `SharedQueue<unknown>`；`cloneUpdateQueue` / `processUpdateQueue` / `enqueueUpdate` 全部走精确字段；`update` 改 `Update \| null` 并收窄 |
| `ReactFiberConcurrentUpdates.ts` | 严格类型的 `ConcurrentQueueEntry`；各导出按精确参数类型直接写 `queue.pending`，消除对象跨函数/数组传递 |
| `ReactFiberHooks.ts` | 6 处 dispatch/startTransition 闭包捕获修复；`currentlyRenderingFiber.flags \|=` 改为显式赋值 |
| `ReactFiberStack.ts` + 各 cursor 声明 | `StackCursor.current: T \| null`；`createCursor<...>(null)` 补显式类型参数 |
| `ReactFiberAsyncDispatcher.ts` / `ReactFiberConfig.ts` / `ReactFiberWorkLoop.ts` / `ReactChildFiber.ts` / `shared/ReactElementType.ts` | 补齐 `DefaultAsyncDispatcher.getOwner`；删除未实现的 `setProperty`/`removeProperty`；`completeUnitOfWork` 提前 `break`；`pushDebugInfo` 与 dev-only 元素字段支持 `undefined` |
| `packages/react/src/reconciler/renderer.ts` | 移除 `Reflect.get/set/deleteProperty/has`，改用 `declare global` 严格类型全局属性 |
| `packages/react/src/reconciler/reconciler.ts` / `host-config.ts` | 补齐 `createContainer` 第 10 参数；`hostNodeStates` 改按节点 id 索引的 `Array<HostNodeState \| null>`（对象跨 `any` 边界被复制时仍按 id 共享状态）；修正 `getChildHostContext`、`finalizeInitialChildren` 参数签名 |

回归验证：`npx tsc --noEmit -p vendor/react-ts/tsconfig.json` **0 错误**；React coverage **11034/11034 静态、0 blocker**；Solid coverage **1414/1414 静态、0 blocker**；本轮改动 **0 处新增 `any`、0 处诊断日志残留**。

### 7.9 组件库严格类型改造（实测结论）

`packages/react/scriptc/index.ts` 原先只暴露 reconciler/renderer，自带 headless 组件库（`button` / `select` / `combobox` / `dialog` / `tooltip` / `floating` / `animate-presence`）从未在 scriptc 上真实运行。按"联合类型 + 类型收窄、不写 `any`"逐层修复后，`Button` 组件探针已在真实 GPUI 窗口编译并渲染无异常，组件库代码区 `any` 归零。

核心发现与改动：

| 问题 | 根因 | 修复 |
|---|---|---|
| `useContext` 推成 `unknown`（SC0001） | `vendor/react-ts/react/src/ReactContext.ts` 的 `createContext<T>(): any` | 返回严格 `ReactContext<T>`；`Provider`/`Consumer` 初始 null 槽位改 `T \| null` 联合类型并在赋值后收窄；6 处 `<XContext.Provider>` 改为 `createProviderElement`（`packages/react/src/components/provider.ts`，npm 与 scriptc 两条路径共用） |
| `Ref<any>` / null 赋值 | `setRefs` 的宽化 `Ref<any>`、`RefObject.current: T` | `RefObject<T> = { current: T \| null }`、`Ref<T = unknown>`、`setRefs<T>(...refs: Array<Ref<T> \| undefined>)`；`getElementRef` 移除 `Object.getOwnPropertyDescriptor`（无 lowering），改读 `element.ref`；`mergeRefs` 转调 `setRefs` |
| `SC1090` aria spread | `HostProps` 的 `[aria: \`aria-${string}\`]` 模板字面量索引签名 | 改为显式列出 7 个已支持的 `aria-*` 属性，并重建 `packages/native/dist/host.d.ts` |
| `SC1101` checked-dynamic props spread | `EventPayload.detail?: any` + `Instance.props: Props → Ref<PublicInstance> → Instance` 递归 + rest 解构 spread | `detail?: JsonValue` 严格联合；`Instance.props: HostProps` 打断递归；`floating.tsx` 新增 `hostProps` 逐字段严格拷贝，3 个根组件不再依赖 rest spread |
| JSX cast / 类型断言 | `button.tsx` 的 `as StyleDesc \| undefined`、`floating.tsx` 的 `value as T` | 显式泛型参数 `resolveStyle<ButtonState>` 与 `RefObject.current` 联合类型消除断言 |

回归验证：React counter **11034/11034 静态、0 blocker** 且真实窗口渲染正常；Solid counter **1414/1414 静态、0 blocker**；`npx tsc --noEmit -p vendor/react-ts/tsconfig.json` 与 `packages/native/tsconfig.json` **0 错误**；`Button` 探针编译链接并在 Xvfb 下 `[pan] mount complete` 无异常；组件库代码区 `any` **0 处**。

剩余编译器限制：全组件探针里仍有 4 处 `SC2002`（`vendor/react-ts/react/index.ts` 的 `forwardRef` 把 `{ $$typeof, render }` 断言成 callable exotic component 时，宽 Props 记录无法通过 scriptc 的 width-coerce）；这是 `forwardRef` 的 callable cast 限制，与组件库类型严格度无关，涉及宽 Props 的部分组件仍需逐个收窄 props 或等待编译器支持。

### 7.10 自定义 `ReactIterable`：消除 `SC9001`（实测结论）

`SC9001: union ... arm N is generator` 的根因是 scriptc 把标准库 `Iterable<T>` 映射为内部 generator arm，这种 arm 没有静态记录布局，出现在需要静态布局的联合里就会触发内部错误。最小探针复现：`type RN = { kind: "el" } | Iterable<number> | string | null` 报 `SC9001`；把 `Iterable<number>` 换成手写 `{ [Symbol.iterator](): Iterator<RN> }` 后编译通过。

在 `vendor/react-ts/react/index.ts` 中落地自带迭代器协议，保留 `ReactNode` 官方"递归可迭代"语义：

```ts
export type ReactIteratorResult<T> =
  | { done?: false; value: T }
  | { done: true; value: unknown };
export interface ReactIterator<T> { next(): ReactIteratorResult<T> }
export interface ReactIterable<T> { [Symbol.iterator](): ReactIterator<T> }
export type ReactNode = ReactElement | ReactIterable<ReactNode> | string | number | boolean | null | undefined;
```

三个关键点：

1. **必须用 `interface`，不能用 `type` 别名**：`type ReactIterable<T> = { [Symbol.iterator](): ... }` 会让 TypeScript 报 `TS2456: Type alias 'RN' circularly references itself`；接口延迟解析，允许 `ReactNode` 递归引用。
2. **判别式 `ReactIteratorResult<T>`**：`{ done?: false; value: T } | { done: true; value: unknown }` 与 TS 标准 `IteratorResult<T, void>` 结构兼容（数组、generator 都可赋值给 `ReactIterable<T>`），且 `for-of` 推断元素类型为 `T` 而不是 `T | undefined`；`done: true` 分支用 `unknown` 而非 `undefined`，兼容 generator 的 `void` 返回值，全程无 `any`。
3. **`SC9001` 消失，但 `ReactNode` 在 props 记录里仍降为 checked-dynamic `unknown`**：递归的迭代器方法让 scriptc 无法为整个联合生成静态布局。全组件探针从 `SC9001 + SC2002` 变为 **0 处 `SC9001`**（仅剩 `forwardRef` callable cast 的 `SC2002`）；若把组件库 `ElementNode` 直接替换成 `ReactNode`，props 里的 `children` 会变成 `unknown`，`SC2002` 反而从 11 处变为 8 处但布局退化。因此组件库继续保留具体的 `ElementNode = ElementChild | Array<ElementChild>`，全局 `ReactNode` 使用 `ReactIterable`。

回归验证：`npx tsc --noEmit -p vendor/react-ts/tsconfig.json` 0 错误；`scriptc coverage vendor/react-ts/index.ts --coverage=reached --fail-on=blockers` **9988/9988 静态、0 blocker**；React counter 在真实 GPUI 窗口点击两次 `0 → 2`；全组件探针 0 处 `SC9001`。

### 7.11 全组件真实渲染跑通：`Effect` 槽位、context 与函数式 `forwardRef`（实测结论）

全组件真实 GPUI 探针（Button / Select / Combobox / Dialog / Tooltip / AnimatePresence / motion）此前编译 0 error，但运行时在 `Select` 的 `useLayoutEffect` 崩溃，逐层修掉三个问题后已完整挂载（`[pan] mount complete`，无运行时异常）：

| 问题 | 根因 | 修复 |
|---|---|---|
| `null is not representable in a '{ create: ...; deps: unknown; ... }' slot`（`pushSimpleEffect`），随后 `expected null \| undefined at $.lastEffect` | `Effect.next: Effect` 初始化为 `null as any`；函数组件的 effect 队列复用 `Fiber.updateQueue as any`，`any` 初始为 null 导致槽位固化为 `null \| undefined` | `Effect.next: Effect \| null` 并写 `null`；按 `updateQueueState` 模式给 `Fiber` 增加精确字段 `functionComponentUpdateQueue: FunctionComponentUpdateQueue \| null`，`createFiber` / `createWorkInProgress` 同步，替换 `ReactFiberHooks.ts` 与 `ReactFiberCommitEffects.ts` 中全部 `updateQueue as any` |
| 提交阶段死循环 | effect 循环链表靠 `effect !== firstEffect` 判等收尾，checked-dynamic 读出的 `next` 可能是副本，判等永不成立 | `FunctionComponentUpdateQueue` 增加 `effectCount: number`，`pushEffectImpl` 递增、`resetFunctionComponentUpdateQueue` 清零，提交遍历改按计数 `for` 循环 |
| `SelectTrigger must be used inside Select` / 最小探针 `context lost: 0` | `pushProvider` 内给 `context._currentValue = nextValue` 赋值后，`readContextForConsumer` 仍读到旧值：context 记录跨函数边界被复制，写在了副本上 | 新增 `ReactContextValues.ts`，以 `registerContextValue` / `getContextValue` / `setContextValue` 把当前值存在按 `context.id` 索引的共享数组；`ReactContext<T>` 增加 `id: number`，`createContext` 注册，`pushProvider` / `popProvider` / `readContextForConsumer` 与 `HostTransitionContext` 全部走 id 表 |

同时按 callable 契约改造 `forwardRef`：React 19 官方 `react.production.js:480` 返回 `{ $$typeof: REACT_FORWARD_REF_TYPE, render }`，其公开类型是 callable `ForwardRefExoticComponent<P>`；scriptc 不能把该记录断言为可调用类型（SC2002）。改为返回**挂官方成员字段的函数**（`elementType.$$typeof = REACT_FORWARD_REF_TYPE`、`elementType.render = render`），并在 `createFiberFromTypeAndProps` / `mountLazyComponent` / `isSimpleFunctionComponent` 中让 `$$typeof` 标签优先于 `typeof === "function"` 分派，`updateForwardRef` 仍读取 `Component.render` 并传递真实 ref。结合自定义 `ReactIterable` 后，全组件探针编译 **0 error**，此前对象版残留的 11 处 `SC2002` 全部消除。

### 7.12 Dashboard 示例与 `AnimatePresence` 收敛（实测结论）

新增 `examples/dashboard.tsx`（`npm run dashboard`），在单个真实 GPUI 窗口内渲染全部组件库原语：Button、Select（Trigger/Value/Content/Group/Label/Item/Separator/ScrollButton）、Combobox（Input/Trigger/Value/Content/List/Item/Empty/Group/Label/Separator）、Dialog（Trigger/Portal/Backdrop/Popup/Title/Description/Close）、Tooltip（Provider/Trigger/Content）、AnimatePresence、motion.div、FloatingLayer。

过程中发现并修复两个组件库类型/运行时问题：

| 问题 | 根因 | 修复 |
|---|---|---|
| `MotionDivProps` 不接受 `key`，`AnimatePresence` 无法追踪退出动画 | `MotionDivProps` 仅继承 `MotionProps`，未继承 `Props`（`key`/`ref`/事件） | `MotionDivProps extends Props, MotionProps` |
| 点击任意 state 触发 `Maximum update depth exceeded`（`animate-presence.ts:175`） | `AnimatePresence` 的两个 `useLayoutEffect` 用数组引用和 `child !== renderedChildren[index]` 对象身份判等；scriptc 跨布局复制记录，判等恒真导致 `setRenderedChildren` 无限循环 | 改为按稳定的 key 序列字符串（`presentKeysSequence` / `nextKeysSequence` / `renderedKeysSequence`）比较，effect 依赖全部是原始值 |

Tooltip 在 dashboard 中使用 `defaultOpen` + `asChild`，确保 `TooltipTrigger` 的 mouse 事件直接合并到 Button 上（GPUI 的 hover 不向包裹 `div` 冒泡）。实测 Button 点击 `0 → 2`、Select / Combobox / Dialog 弹层展开、AnimatePresence toggle 均正常，无运行时异常。

### 7.13 `<anchored>` 定位：重编原生 FFI 库后修复

Dashboard 实测发现 Select / Combobox / Tooltip / Dialog 的浮层都落在父容器左上角并覆盖 trigger（`SelectTrigger` 被拉高、浮层贴在右侧）。分两层根因，现均已修复：

1. **JS 侧**：scriptc 把 `createInstance` 收到的 `Props` 写入 `Instance.props: HostProps` 时裁剪掉非 `HostProps` 字段，导致 `<anchored>` 到达 `syncCustomProps` 时只剩 `style`。修复：在 `AnchoredLayoutProps` 中显式声明原生字段，并在 `HostNodeState.props: Props` 保存完整 props 供 `materialize` 使用，保证 `side/align/gap/position/anchor/offset/fit/snapMargin/deferred/priority/occlude/fill` 完整发往 FFI 批处理。
2. **原生侧**：`packages/native-ffi/src/retained.rs` 的 `NodeSnapshot` 原本只带 `style/content/events/children`，`custom_props` 在快照时被丢弃；`gpui_view.rs` 也把所有元素当普通 `Div` 渲染。修复并重新执行 `./build.sh`：
   - `NodeSnapshot` 增加 `custom_props` 与 `parent`；
   - 普通节点套 `Measured` 元素，在 `prepaint` 阶段记录窗口坐标 bounds；
   - `<anchored>` 由 `AnchoredNode` 渲染：绝对定位容器（不参与父 flex 布局）+ `deferred(priority)`，在同帧 `prepaint` 中读取前置非文本兄弟（即 trigger）的 bounds，按 `side/align/gap/offset` 计算目标原点，支持 `fill="window"` 全窗覆盖、`position + anchor`、`fit="snap"/"switch"` 与窗口边界翻转/吸附，通过 `window.with_element_offset` 同时作用于绘制与 hitbox；
   - 补齐 `apply_style` 的 `opacity`、`margin*`、`right/bottom`、`alignItems`/`justifyContent` 变体。

实测：`examples/dashboard.tsx` 编译 0 error；Select / Combobox 浮层贴 trigger 下方展开且 trigger 高度不再被撑开，`fill="window"` 的 Dialog 全窗遮罩与居中弹窗正常，Tooltip 浮层正常，Button 点击 `0 → 2`；React/Solid counter、`tsc --noEmit` 与 `scriptc coverage` 均回归通过。剩余已知问题：点击空白处的 outside-press dismissal 未关闭已展开的 Select/Combobox 浮层（与定位无关）。

### 7.14 对齐 Bun 版原生表现（样式、anchored、事件、窗口键）

以移植前的 Bun/napi-rs 实现（`git show 6f7f281^:packages/native/src/`）为规格，把静态 FFI 后端的原生渲染对齐到同一套语义。此前 `<anchored>` 由 FFI 侧用 `Measured` 记录前置兄弟 bounds + `with_element_offset` 自算坐标，样式与事件也只覆盖一小部分，导致浮层定位、颜色解析、outside-press、Escape 关闭与 Bun 版不一致。

| 模块 | 对齐内容 |
|---|---|
| `packages/native-ffi/src/style.rs`（新增） | 移植 Bun `style.rs` + `renderer.rs::apply_styles`：csscolorparser 0.8.3 颜色解析（含 `transparent`/rgba/oklch）、linear-gradient、`DimensionValue`（px/%）、fontWeight、flex/grid、gap、min/max、border 各边、boxShadow、text 与 overflow、`should_occlude`、`parse_cursor`、hover/active 交互 refinement |
| `packages/native-ffi/src/anchored.rs`（新增） | 移植 Bun `custom_elements/anchored.rs`：GPUI 原生 `gpui::anchored()` + `wrap_at_trigger` 零尺寸容器、`resolved_anchor`/`resolved_offset`、`fit=snap/switch` + `snap_to_window_with_margin`、`deferred(priority)`、`occlude`、`fill="window"` 视口覆盖、未声明背景时强制 `0x1A1A1A` 不透明表面（显式 `transparent` 除外） |
| `packages/native-ffi/src/gpui_view.rs` | 移除自算坐标的 `Measured`/`AnchoredNode`/`Shared.bounds`；节点挂 `ElementId::Integer(id)` 并按 `should_occlude` 选择 `occlude()` 或 `block_mouse_except_scroll()`；事件按 Bun 版绑定：`click` 改为 `on_mouse_up(Left)`、`mouseDownOutside` 用 `on_mouse_down_out`、`mouseEnter`/`mouseLeave` 用 `on_hover`、补齐 `mouseUp`/`mouseMove`/`scroll`/`keyDown`/`keyUp`/`auxClick`；新增 `KeyboardBridge` 发 `windowKeyDown`/`windowKeyUp`；`MotionEmitter` 发一次 `motionComplete` 使 `AnimatePresence` 收敛；补齐 aria-label/role 与 tabIndex |
| `packages/native-ffi/src/lib.rs` / `retained.rs` / `Cargo.toml` | 注册 `anchored`/`style` 模块；新增 `serde` derive 与 `csscolorparser` 依赖 |
| `vendor/react-ts/react-reconciler/src/ReactFiberCommitWork.ts` | 修复 outside-press 触发卸载时的 `expected object at $, got null`：`detachFiberAfterEffects` 的 `hostInstance` 改为 `Instance \| null` 联合类型并收窄 |

同时修正键盘/鼠标事件负载中 `keyChar`/`pressedButton` 为 `None` 时输出 `null` 的问题（改为省略字段），避免 JS `EventPayload` 联合类型报 `expected string | undefined, got null`。

实测（`examples/dashboard.tsx` + `./build.sh` 重编后）：Button 点击 `0 → 2`、Toggle 关闭/恢复 motion notice、Select/Combobox 浮层贴 trigger 下方并点击空白关闭、Dialog 全窗遮罩居中且 Escape 关闭、Tooltip 正常，全程 0 运行时异常；React/Solid counter 均点击 `0 → 2`；`tsc --noEmit` 0 错误；`scriptc coverage vendor/react-ts/index.ts --coverage=reached --fail-on=blockers` **9988/9988 静态、0 blocker**。

已知边界：FFI 版不驱动 Bun `motion.rs` 的插值动画时间线，`motionComplete` 在首帧直接完成，因此视觉上无过渡但终态与 Bun 版一致；`overflow: scroll`、`fileDrop`、焦点订阅（`focus`/`blur`）尚未移植。

## 8. 复现命令

```bash
cd /workspace/pan
npm install --allow-remote=all --ignore-scripts
npx tsc --noEmit -p vendor/react-ts/tsconfig.json
npx tsc --noEmit -p scripts/tsconfig.json
scriptc coverage vendor/react-ts/index.ts --coverage=reached --fail-on=blockers
scriptc build vendor/react-ts/index.ts --emit=obj -o /tmp/react_ts_final.o

# 构建真实开源 GPUI 静态库（crates.io gpui 0.3.0，无需 zed/ 子模块）
(cd packages/native-ffi && ./build.sh)
scriptc coverage packages/react/scriptc/index.ts \
  --ffi packages/native-ffi/ffi.linux-x64-gnu.json \
  --coverage=full --fail-on=blockers
scriptc build packages/react/scriptc/index.ts \
  --ffi packages/native-ffi/ffi.linux-x64-gnu.json \
  -o /tmp/pan_react_ffi_entry

# React 19 可交互计数器（联合类型 + 精确类型生产构建）
scriptc build examples/counter.tsx --ffi packages/native-ffi/ffi.linux-x64-gnu.json -o /tmp/react-counter
xvfb-run -a -s "-screen 0 1280x800x24" /tmp/react-counter

# Solid 可交互计数器（构建期 Babel 预编译 + 运行期纯静态原生 FFI）
cd examples
npm run solid-counter
# 或编译为可执行文件后用 Xvfb 运行
node ../scripts/solid-scriptc.mjs solid/counter.tsx
scriptc build .scriptc/generated/counter.js --ffi ../packages/native-ffi/ffi.linux-x64-gnu.json -o /tmp/solid-counter
xvfb-run -a -s "-screen 0 1280x800x24" /tmp/solid-counter

# 无显示服务器时，用 Xvfb 运行链接了真实 GPUI 的 scriptc 可执行文件
xvfb-run -a -s "-screen 0 1280x800x24" /path/to/pan-app
```

## 7.15 打包体积与性能实测（scriptc FFI vs Bun/napi JS 版）

实测环境：Linux x64，标准 release（thin LTO + strip），bun 1.5.0。

### 体积

| 产物 | 体积 | 备注 |
|---|---|---|
| counter 可执行（未 strip） | 37.2 MB | 带 debug_info |
| counter 可执行（strip 后） | 29.0 MB | 当前标准发布体积 |
| dashboard 可执行（strip 后） | 31.8 MB | 应用逻辑仅占 ~2.8 MB，其余是 GPUI 静态库 |
| `opt-level="z"` + fat LTO 静态库 | 59.0 → 44.9 MB（-24%） | 实测，产物估算降至 ~15–18 MB |
| 叠加 `upx --best` | 29.0 → 10.7 MB（-63%） | 实测可运行；窗口出现 472ms vs 101ms |
| 对照：bun 1.5.0 运行时本体 | 159.2 MB | JS 版 = bun 运行时 + 应用 JS + GPUI napi cdylib |

结论：当前 29 MB 约为 JS 版分发的 1/6；`opt-level="z"` + fat LTO + UPX 极限可压到 **~7–8 MB**（约 1/20）。UPX 启动解压代价 ~370ms，按需取舍。

### 性能

| 指标 | scriptc FFI 版 | Bun/JS 版 | 说明 |
|---|---|---|---|
| 启动到窗口出现 | ~100 ms | —（未实测旧版） | 两者均由 GPUI 初始化主导，运行时差异被掩盖 |
| 常驻 RSS（counter/dashboard） | 143 / 156 MB | — | 大头是 GPUI 渲染栈、字体与纹理 |
| 数值密集微基准（含进程启动） | 8 ms | 14 ms | bun JIT 对数字循环优化接近原生 |
| 对象/字符串密集微基准 | 耗时相当（20–30 ms） | 相当 | 但峰值内存 2.5 MB vs 39 MB（≈15×） |
| 事件→渲染路径 | 无跨语言 marshalling | 每次 UI 事件双向 napi 序列化 | 交互密集场景结构性优势 |

结构性差异：JS 版每个事件回调、每次节点树快照都要跨 napi 边界做 JS↔serde_json 序列化；scriptc 版把 TS AOT 编译进同一进程，逻辑对象驻留原生内存（无 GC 堆，对象密集负载内存 ≈15×），事件到渲染零 marshalling。纯计算吞吐 bun JIT 已很强，CPU 层面提升有限；优势集中在**体积、常驻内存与交互路径延迟**。

### 补充（已更正）：Bun 1.5.0 的两种二进制编译与 scriptc AOT 的区别

> 更正：此前把「Bun 的 AOT 只是单文件封装、不生成机器码」写成普遍结论是**错误的**。Bun 1.5.0 提供两种编译方式，需要区分：
> - `bun build --compile`（默认 JIT）：打包 JS 源码 + 内嵌完整 Bun 运行时（含 JavaScriptCore JIT），二进制中可检索到 JS 源码；`--minify` 不减体积，恒定 161.1 MB。
> - `bun compile`（= `bun build --compile --aot`，实验性）：构建时做类型检查并**把 TS/JS 编译成机器码**，运行期无 JIT；产物中已检索不到 `isPrime` 等 JS 源码，但仍携带 Bun 运行时（GC、对象模型，可检索到 `JavaScriptCore` 特征串）。支持 `--trim` 裁剪未使用的 Bun API、`--no-compile-runtime`、`--explain` 等。

同一份微基准实测（15 次中位，含进程启动；环境 Linux x64，bun 1.5.0）：

| 维度 | `bun build --compile`（JIT） | `bun compile`（真 AOT） | `bun compile --trim` | `scriptc build` |
|---|---|---|---|---|
| 编译内容 | 打包 JS + JSC JIT | TS/JS → 机器码 + Bun 运行时 | 同上，裁剪未用 API | TS → 原生机器码，无 JS 引擎/GC 堆 |
| 体积（micro.ts） | 161.1 MB | 70.5 MB | **19.5 MB** | 0.06 MB（纯逻辑）；29 MB（含 GPUI 静态库） |
| 峰值 RSS（micro.ts） | 19.2 MB | 13.9 MB | 13.1 MB | **1.3 MB** |
| 纯数值计算（micro.ts） | 11.3 ms | 10.6 ms | 9.4 ms | **7.4 ms** |
| 动态对象/字符串（obj.ts） | 22.5 ms | **13.0 ms** | — | 36.5 ms |
| 峰值 RSS（obj.ts） | 35.4 MB | 24.4 MB | — | **2.7 MB** |

结论修正：
1. **Bun 确实能把 JS 编译为机器码二进制**（`bun compile`），上轮「Bun 的 AOT 只是单文件封装」的说法仅适用于 `bun build --compile`，已更正。
2. **体积**：真 AOT 比 JIT 版小一半以上（70.5 MB），`--trim` 可进一步降到 19.5 MB；但真 AOT 仍内嵌 Bun 运行时，而 scriptc 无运行时，纯逻辑体量差距明显。GPUI 场景下 scriptc 单文件 29 MB（含 GPUI 静态库），Bun 版还需额外携带 GPUI napi cdylib，且 `--trim` 会受动态 `require`/napi 加载限制。
3. **CPU**：不能说「AOT 一定更快」。纯数值循环 scriptc 略快（7.4 vs 10.6 ms）；动态对象/字符串负载上 `bun compile` 明显更快（13.0 vs 36.5 ms）——scriptc 对 `Record<string, unknown>`、联合类型收窄等有运行时检查开销，而 Bun AOT 的类型推断可生成固定偏移属性访问。
4. **确定优势**：scriptc 的内存占用约为 `bun compile` 的 1/10（1.3–2.7 MB vs 13.9–24.4 MB）、无 GC 堆，以及在 GPUI 场景里事件到渲染**零 napi 序列化**；Bun 版每次 UI 事件与节点树快照仍需跨 napi 边界做 JS↔serde_json 转换。GPUI 场景启动与交互由原生渲染栈主导，实际差距小于纯微基准。

## 7.16 移植 motion 时间线、overflow scroll、focus/blur、fileDrop

对齐上一节遗留的四个 Bun 版能力缺口（§7.14 末尾清单），全部按 `git show 6f7f281^:packages/native/src/` 原实现移植到 FFI 后端并重编 `libgpuix_ffi.a`。

| 能力 | 实现 | 文件 |
|---|---|---|
| motion 插值时间线 | `motion.rs` 逐字移植 Bun `motion.rs` 状态机：`MotionStyle` 八字段插值、`initial/animate/transition`（duration/delay/ease）、`easeOut/ease/easeIn/easeInOut/linear/cubic-bezier`、retarget 从可见值续插、generation/isExit settle 语义；Bun 原 7 个单元测试随移植照搬并通过。渲染侧 `MotionState` 按 id 驻留 GPUI 线程，`build_node` 每帧 `sync` + 用可见值覆写样式副本，`MotionEmitter::paint` 推进 `frame()`、settle 时发 `motionComplete`，渲染循环在动画活跃期 `request_animation_frame` | `packages/native-ffi/src/motion.rs`（新增）、`gpui_view.rs` |
| overflow: scroll | 轴向解析与 Bun 相同：`overflowX/Y` 覆写 `overflow`；双轴 `overflow_scroll`、X 轴 `flex().min_w_0().overflow_x_scroll().restrict_scroll_to_axis()`、Y 轴 `overflow_y_scroll`；`ScrollHandle` 按 id 驻留 GPUI 线程（Rc 非 Send，仿 Bun 的 `thread_local SCROLL_HANDLES`），跨帧保持滚动偏移；scroll 事件补 `precise`/`touchPhase` | `gpui_view.rs` |
| focus/blur | 仿 Bun `sync_focus_handles`：可聚焦元素（focus/blur/keyDown/keyUp 监听、tabIndex、input/textarea）按 id 建持久 `FocusHandle` + `track_focus`，`autoFocus` 仅创建时聚焦一次，`cx.on_focus/on_blur` 订阅按 `(id, event)` 去重并随元素卸载保留清理 | `gpui_view.rs`、`retained.rs`（snapshot 增 `auto_focus`） |
| fileDrop | `el.on_drop::<ExternalPaths>`，仅保留合法 UTF-8 路径，负载 `x/y/paths`（鼠标位置） | `gpui_view.rs` |

### 验证

- `cargo test -p pan-native-ffi motion`：**7/7 通过**（Bun 原测试逐字移植：插值/retarget/精确收敛/拒绝非法值/零时长 settle/新 generation settle）。
- dashboard 真窗交互：exit 动画中途帧呈半透明半折叠（插值真实运行），settle 后 notice 被 `AnimatePresence` 卸载；enter 终态与初始挂载帧**逐像素 diff = 0**（精确收敛）；`overflow: scroll` Activity 列表滚轮滚动 + 裁剪正常；Select/Combobox/Dialog/Escape 全链路 0 运行时错误。
- React counter 点击 `0 → 2`，截图与对齐版字节一致（无回归）。
- `tsc --noEmit`（vendor/react-ts）0 错误；`scriptc coverage` 仍 **9988/9988（100%）静态、0 blocker**。

### 仍余边界

- programmatic `scrollTo` / `scrollIntoView`（Bun 的 napi 方法与虚拟列表窗口化）未进 FFI ABI——scriptc 应用路径目前没有调用方，元素级滚轮滚动已覆盖。
- 滚动条可视 thumb（Bun `scrollbar_overlay`）未移植；`overflow: scroll` 功能完整、视觉无 thumb。

## 7.17 Bun 版 dashboard 视觉对比与真 AOT 体积实测

用**同一份 `examples/dashboard.tsx`** 在原 Bun/napi 版（`6f7f281^`，npm 预编译 `@ts-pan/native-linux-x64-gnu@0.11.0` 的 `pan-native.linux-x64-gnu.node`，50.02 MiB）与 scriptc 静态 FFI 版分别运行、截图并做像素级对比。

### 视觉一致性

| 场景 | 平均像素差 | 差异像素占比 |
|---|---|---|
| Preview | 0.000 | 0.0002% |
| Select 展开 | 0.000 | 0.0003% |
| Combobox 展开 | 0.000 | 0.0002% |
| Dialog 打开 | 1.958 | 2.552% |

配色、字号、卡片与侧边栏布局、Tooltip、Select/Combobox 浮层贴 trigger 下方、Dialog 全屏遮罩居中、FloatingLayer 定位均一致。此前两处可辨识差异的排查与处理：

1. **Combobox placeholder（已修复）**：Bun 版显示 `Search...`，scriptc 版为空白。根因是 `custom_elements/input.rs::layout_text` 在编辑器内容为空时用 `0x8f8f8fff` 绘制 `placeholder`，而 FFI 后端把 `<input>` 当普通 `div` 渲染，未消费 `custom_props["placeholder"]`。修复见 `packages/native-ffi/src/gpui_view.rs::attach_content`：`input`/`textarea` 在 `value` 与 `content` 均为空时以同色绘制 placeholder 子节点。重编 `libgpuix_ffi.a` 后 Preview / Select / Combobox 三张截图与 Bun 版平均像素差均为 **0.000**，placeholder 的位置、字号与灰度完全一致。
2. **Dialog popup 高度（Bun 基线 bug，scriptc 行为正确）**：Bun 版 popup 约 y=329–492（高 164px），scriptc 版约 y=315–503（高 189px），视觉上 scriptc 版上下各多 ~15px。此前归因于「两版 `dialog.tsx` 实现差异」是**错误的**——两版 `dialog.tsx` 与 `dashboard.tsx` 的 JSX/样式完全一致（仅 TS 类型与 Provider 写法不同）。受控实验（同一份 Bun/napi 渲染器，逐层剔除属性）证明：相同的 `padding: 24` 卡片在普通容器中上下留白均 24px；一旦套入 `<anchored fill="window">` 且该层使用 `display:flex; alignItems:center; justifyContent:center`，Bun 版 popup 的 `padding-bottom` 变成 0（按钮紧贴底边），与 `deferred`/`occlude`/backdrop 无关。根因是 Bun 预编译 `.node` 链接的 zed `gpui 0.2.2` 在 anchored 全窗口 flex 居中层下的布局缺陷；scriptc 版链接 crates.io `gpui 0.3.0`，上下 24px 对称，符合 CSS `padding: 24`。因此保留 scriptc 的正确布局，不为对齐而复现 Bun 的 bug；剩余 1.958 的平均像素差全部来自这一处。

### 打包体积（同一份 dashboard 源码）

| 形式 | 体积 | 可独立运行 |
|---|---|---|
| `scriptc build`（strip 后） | **30.46 MB** | 是，单文件含 GPUI 静态库 |
| `scriptc build`（未 strip） | 38.54 MB | 是 |
| `bun compile`（真 AOT，含 `.node`） | **128.62 MB** | **否，加载 napi 插件后 segfault** |
| `bun compile --trim` | 109.90 MB | 否，同样 segfault；`--trim` 报告 zod `new Function`、动态 `require`、`.node` 加载阻止裁剪 |
| `bun compile --aot-allow-code-from-disk` | 137.05 MB | 否，同样 segfault |
| `bun build --compile`（JIT 单文件） | 154.42 MB | 否，动态 `require('./pan-native.linux-x64-gnu.node')` 未被打包，运行报 `Cannot find module` |
| `bun run dashboard.tsx`（官方运行方式） | 151.83 MB（bun）+ 50.02 MB（`.node`）≈ 202 MB | 是（已实测截图） |

体积对比：可运行的 Bun 版比 scriptc 版大 **约 4.2×（真 AOT 理论体积 128.62 vs 30.46 MB）**；实际能跑起来的 Bun/JIT 分发约 202 MB，是 scriptc 的 **≈ 6.6×**。

关键结论：Bun 1.5.0 的真 AOT 确实把 TS/JS 编译成机器码，但**与 PAN 的 napi-rs `.node` 原生插件不兼容**——`mount complete` 后立即 `Segmentation fault`（普通 AOT、`--trim`、`--aot-allow-code-from-disk` 三种形式均复现）。因此 PAN 场景里 Bun 目前只能以 JIT 方式运行，而 scriptc 把 TS 与 GPUI 静态编进同一个原生可执行文件，视觉对齐的同时体积显著更小。

### 补充：Bun 实验性缩体积策略（`--trim` 等）

用户记忆中的「可以把二进制搞得很小」对应 Bun 1.5 的实验性 `--trim` 及配套标志（`--disallow-code-generation-from-strings`、`--trim-locales`、`--no-compile-function-source`、`--no-compile-runtime`），见 `bun.com/docs/compiler/size`。

**hello world 实测（复现官方数字）**：

| 形式 | 体积 |
|---|---|
| `bun build --compile` | 161.1 MB |
| `bun compile --trim` | **19.4 MB**（trimmed 51.0 MB，缩小 8.3×） |
| `bun compile --trim` + 极限组合 | 19.4 MB（已到下限） |
| `bun compile --no-compile-runtime` | **0.6 MB**（需本机 bun 配合 `--aot-program-file`） |

**dashboard（含 GPUI `.node`）实测**：

| 形式 | 体积 | 说明 |
|---|---|---|
| `bun compile` | 128.62 MiB | 含 50.02 MiB `.node`，运行 segfault |
| `bun compile --trim` + 极限组合 | **108.69 MiB**（仅裁掉 16.8 MB） | `--explain=trim` 显示被 `zod` 的 `new Function`、`native/index.js` 动态 `require`、`.node` 的 `bun:ffi.dlopen`/`process.dlopen` 阻塞 |
| `bun build --compile --trim --disallow-code-generation-from-strings --production` | 84.96 MiB | 仅裁 CLI（70.4 MB），`.node` 未被打包，仍需额外 50 MiB 且运行报 `Cannot find module` |
| `bun compile --no-compile-runtime` | 57.09 MiB | 需 bun 本体 151.83 MiB + `.node` 50.02 MiB，总分发 ≈259 MiB |

结论：`--trim` 对纯 JS/TS CLI 确实能把体积砍到 19.4 MB（甚至 0.6 MB 共享运行时），但 PAN 应用依赖 napi `.node` 与动态加载，`--trim` 的关键裁剪路径全部被 `native-code`/`dynamic-import`/`eval` 阻塞，且 AOT 产物仍 segfault。scriptc 的 **30.46 MB 单文件**仍是当前唯一可独立运行且视觉对齐的最小打包结果。

## 7.18 npm 发布与 `pan build` 零配置绑定

对外发布 5 个包，统一版本 `0.11.0`：

| 包 | 内容 | tarball 体积 |
|---|---|---|
| `@ts-pan/native-ffi` | `libgpuix_ffi.a`（Linux x64）、三平台 FFI manifest、`index.d.ts`、`gpuix_ffi.h/.c` | 14 MB |
| `@ts-pan/native` | 渲染器协议、静态 FFI 后端 `js/ffi.ts`、自包含 `ffi-declarations.d.ts` | 127 KB |
| `@ts-pan/react` | `dist` + `src` + `scriptc` 入口 + 自包含静态 React 移植 `scriptc/vendor/react-ts` | 376 KB |
| `@ts-pan/solid` | Solid 渲染器与组件 | 43 KB |
| `@ts-pan/cli` | `pan` 命令、内置 `scriptc@0.6.0` 与 `@ts-pan/native-ffi` | 6.9 KB |

依赖全部由 `file:` 改为精确版本号（workspace 内由 npm workspaces 自动链接，发布后从 registry 解析）。`@ts-pan/native/js/ffi.ts` 的声明引用改为包内 `../ffi-declarations.d.ts`，`@ts-pan/react` 自带静态 React 移植，两者不再依赖仓库相对目录。

### `pan build` / `pan run` / `pan coverage` 行为

- 默认注入 `--ffi <平台 manifest>`（Linux x64 / macOS arm64 / Windows x64），其余参数**原样透传**给 `scriptc`；用户显式传 `--ffi` 时不注入。
- 首次在外部项目构建时，`pan` 自动把 `@ts-pan/react`、`@ts-pan/native` 的源码导出到 `<project>/.pan/vendor/@ts-pan/` 并把 `node_modules/@ts-pan/{react,native}` 链接到该目录，生成/补全 `tsconfig.json` 的 PAN 静态 paths（含 `globals.d.ts`）。原因是 scriptc 仅把 realpath 位于 `node_modules` 之外的包当作项目源码编译；留在 node_modules 的拷贝安装会被判为 Node island（`SC8005`）。
- 使用 `.pan/vendor` 布局时默认注入 `--npm-static react,react-reconciler`，让静态 React 移植完全替代 npm 包实体；用户显式传 `--npm-static` 时不注入。
- 在 PAN 仓库 workspace 内构建时，已有静态 paths 生效，不导出 `.pan/vendor`、不注入 `--npm-static`，行为保持不变。

### 干净目录端到端验证

在全新目录只安装上述 5 个 tarball 与 `react`，执行 `npx pan build app.tsx --strip -o dist/app`：

- 自动创建 `tsconfig.json` 与 `.pan/vendor`，0 手工配置、0 错误，产出 **28 MB** 单文件；
- Xvfb 真窗运行标题 `PAN Consumer`，点击 `Count: 0 → 1` 正常；
- 仓库内 `pan build examples/counter.tsx --strip` 同样通过，无回归。

发布到 npmjs.org 有两条路径：

1. **GitHub Actions（推荐）**：`.github/workflows/publish.yml` 支持 `workflow_dispatch`（可先勾选 `dry_run`）与 `v*` tag 触发，按依赖顺序发布五个包。在仓库 Settings → Secrets and variables → Actions 添加 `NPM_TOKEN`（npmjs.org 的 Automation token）即可在 GitHub 上一键发布。
2. **本地发布**：需先在 `https://registry.npmjs.org/` 登录，然后执行 `npm run release`。

平台边界：当前 `@ts-pan/native-ffi` 只随包提供 Linux x64 预编译静态库；macOS arm64 / Windows x64 已在 manifest 中声明，需要对应平台运行 `npm run build:native` 后重新打包发布。

## 7.19 逐组件像素级对比（Bun/napi vs PAN 静态 FFI）

用同一份组件矩阵模板生成 Bun（`@gpuix/react` + napi `.node`）与 PAN（`@ts-pan/react` + 静态 FFI）两套入口，统一 900×615 窗口、相同背景与样式，分别截取稳态与交互态并逐像素对比。总览见 `examples/component-parity-matrix.png`，差异放大与热图见 `examples/component-parity-diff.png`。

### 稳态（8 组场景）

| 场景 | 平均像素差 | 差异>20 像素数 | 结论 |
|---|---|---|---|
| Button（变体/禁用/阴影/渐变） | 0.0283 | 0 | 仅 `boxShadow` 光晕最大差 13 |
| Select（defaultOpen + group/separator） | 0.0000 | 0 | 逐像素一致 |
| Combobox（defaultOpen + placeholder） | 0.0000 | 0 | 逐像素一致 |
| Dialog（defaultOpen + backdrop/popup） | 0.0000 | 0 | 逐像素一致 |
| Tooltip（四方向 defaultOpen） | 0.0000 | 0 | 逐像素一致 |
| FloatingLayer + AnimatePresence/motion | 0.0000 | 0 | 逐像素一致 |
| Basics（渐变/阴影/边框/padding/input/scroll） | 0.0656 | 609（0.11%） | 仅阴影扩散与文字抗锯齿，最大差 43 |
| Anchored（fill=window + flex center） | 0.0000 | 0 | 逐像素一致 |

### 交互态

| 交互 | 结果 |
|---|---|
| Button hover / active / release / leave | 两侧 0 实质差异；hover 与 active 都正确触发（相对初始态 max=145） |
| Select 点击选项 / outside-press 关闭 | 两侧 0 差异，均正确关闭 popup 并更新值 |
| Tooltip hover / leave | 两侧 0 差异 |
| Dialog Close 点击 / Escape | 两侧表现一致（非 PAN 相对 Bun 的差异） |
| **Combobox 输入过滤**（初始 / `zz` / `Al`） | **已修复**：三态与 Bun 逐像素一致（平均差 0.0000，差异>20 像素数 0） |
| 受控 `<input>` / `<textarea>` 编辑与 `onChange` | 已验证：`value` 与 React state 双向同步，多行与本地编辑不被每帧重建清空 |

### 发现的问题与修复

1. **`<input>` / `<textarea>` 可编辑文本与 `onChange` 未移植（已修复，见 §7.21）**。最初把 `<input>` 当普通 GPUI 容器，只补了空值 placeholder（§7.17）。现已将 Bun 的 `custom_elements/input.rs` 移植到 `packages/native-ffi/src/input.rs`，打通键盘输入、IME、选区/光标、撤销重做、剪贴板、`change` / `submit` / `keyDown` / `keyUp` 事件与受控 `value` 同步。
2. **Context 传播失效（已修复，见 §7.22）**。移植 input 后暴露出 Combobox 输入过滤时 `ComboboxList` 不重渲染：`T` 进入 `ReactContext<T>` 的运行时布局导致跨布局转换时对象被复制（SC2021/SC6001），官方 React 的 `===` 身份契约失效。改为单布局运行时 + phantom `unique symbol` 保留 `T`，彻底消除复制，恢复官方语义。
3. **`boxShadow` 模糊扩散与文字抗锯齿存在极低幅度差异**（≤13 / ≤43）。源于 Bun 基线链接 gpui 0.2.2、PAN 链接 gpui 0.3.0 的渲染差异，不是移植错误；`gpui::BoxShadowValue` 字段与 `apply_styles` 逻辑已与 Bun 对齐。

未覆盖边界：IME 组合态中间帧、虚拟列表滚动、逐帧动画中间态。

## 7.21 `<input>` / `<textarea>` 可编辑实现移植

将 Bun 基线 `custom_elements/input.rs`（2191 行）移植为 PAN retained-tree 后端 `packages/native-ffi/src/input.rs`：

* 模块依赖改为 `crate::gpui_view::{emit, focus_handle_for, key_event_payload, Shared}`、`crate::retained::NodeSnapshot`、`crate::style`，事件通过 `emit(&shared, id, "change", json!({ "value": content }))` 回传 JS；`keyDown` / `keyUp` 由宿主容器跳过以免重复上报。
* `EDITORS: RefCell<HashMap<u64, Entity<TextEditorState>>>` 与 `LAST_PROP_VALUES: RefCell<HashMap<u64, String>>` 为线程本地持久状态；只有 JS 下发的新 `value` 与上次 prop 不同才调用 `sync_prop_value`，避免本地编辑被受控 prop 每帧重建清空。
* 对齐 gpui 0.3.0：`ScrollEvent` / `on_scroll`、`request_virtual_keyboard()`、`cx.read_from_clipboard()`、`&'static str` keybinding，本地实现 `word_range`。
* `retained.rs` 中 `auto_focus` 仅由 `autoFocus` prop 控制；`input` / `textarea` 默认 `tabIndex=0` 但不默认自动抢焦点。`gpui_view.rs::sync_focus_handles` 与 Bun 对齐。
* `input::build` 不再重复调用 `apply_interactive_styles`（宿主容器已应用样式），避免双边框；仅对圆角设置 `overflow_hidden`。
* 依赖新增 `unicode-segmentation = "1"`、`web-time = "1"`。

验证结果：`cargo test` 23/23 通过；`tsc --noEmit` 通过；release 静态库重编后 8 场景稳态回归与移植前完全一致（6 场景 0.0000，Button 0.0283，Basics 0.0656），Combobox `zz` / `Al` 交互态与 Bun 0.0000；`examples/verify-input.tsx` 受控输入实测通过（`<input>` 输入 `hello` 同步 `Controlled value: hello`；多行 `<textarea>` 同步 `Notes length: 11`）。

## 7.20 替换 ScriptC 的可行性验证：TSN 与 Perry（PerryTS）

按用户要求，分别实测了 **TSN 0.7.0**（Rust 编写的 TypeScript 静态子集 AOT 编译器）与 **Perry / PerryTS 0.5.1665**（SWC + LLVM 的 TypeScript AOT 编译器）能否替换 scriptc 作为 PAN 的构建后端。结论：**两者当前都不能直接替换 scriptc**，但 Perry 具备可行的适配路径。

### TSN 0.7.0

* 语法兼容性：以临时 `tsconfig` 放开 `allowImportingTsExtensions` 与 ES2022 lib 后，PAN 源码的 TypeScript 检查仅剩 1 个 TSN 特有错误：
  ```text
  TSN2099 Scheduler.ts:15:30: v2: this member of a namespace import not supported yet (Identifier) — log
  ```
* 静态 FFI 能力：**不支持 scriptc `--ffi` 的 manifest 符号映射**。全局 `declare function gpuix_ffi_*` 在 `tsn check` 中通过，但生成的 C 只把函数名当作字符串内部化；即使链接 `libgpuix_ffi.a`，运行仍报：
  ```text
  ReferenceError: gpuix_ffi_is_terminal is not defined
  ```
* 结论：缺少将 TS 声明直接降低为 C ABI 调用的机制，且仍有 TSN2099 语法限制，不能直接替换。

### Perry / PerryTS 0.5.1665

* 安装需指定官方 registry（腾讯镜像会触发 `EALLOWREMOTE`）：
  ```bash
  npm i -D @perryts/perry@0.5.1665 --registry=https://registry.npmjs.org
  ```
* `declare function panFfi*` 全局声明不会自动解析为 `gpuix_ffi_*` 符号，链接报 `undefined reference to panFfiCreate` 等；`RUSTFLAGS` 补链接参数也无法让 Perry 把全局声明映射到真实 C 符号。
* 按 Perry 的 `perry.nativeLibrary` manifest 机制，用真实 C 符号名 `gpuix_ffi_is_terminal` / `gpuix_ffi_create` / `gpuix_ffi_destroy`、ABI descriptors 与 `prebuilt: /workspace/pan/packages/native-ffi/libgpuix_ffi.a` + `libs` 系统库列表，并设置 `PERRY_ALLOW_PERRY_FEATURES=1`，最小样例成功链接并运行：
  ```text
  Native library: pan-ffi (3 FFI functions)
  Linking prebuilt native library: /workspace/pan/packages/native-ffi/libgpuix_ffi.a
  Wrote executable: perry-manifest-smoke
  Binary size: 8.7MB
  terminal false handle 1
  ```
* 直接编译 `examples/counter.tsx` 可产出 35.4 MB 二进制，但运行报 `Cannot find native binding`：Perry 走了 Node/napi 路径，没有命中静态 FFI manifest。
* 结论：Perry 的 AOT 与 `nativeLibrary` 静态链接能力可用，但要替换 scriptc 需要为 35 个 `gpuix_ffi_*` 符号编写完整 ABI descriptor，并处理 callback（事件 trampoline）、mutable bytes 输出参数与 retained context 句柄等 ABI 形态，属于独立适配工作，不是简单替换。scriptc 的 `--ffi` manifest 仍是目前零改动绑定静态库的路径。

## 7.22 Context 传播失效的根因与 scriptc 正确写法

现象：Combobox 输入 `zz` 时 `ComboboxEmpty` 重渲染并出现 `No matches`，但 `ComboboxList` 没有重渲染，旧的 5 个选项仍留在树里；交互态与 Bun 平均像素差 0.7788。

### 根因：不是循环引用，也不是编译器 bug，而是 `T` 进入了对象布局

scriptc **完全支持循环引用**：`context.Provider = context`、`context.Consumer = { _context: context }` 能编译且在运行时保持 `Provider === context`。用四组最小探针把「循环引用」与「跨布局复制」分开实测：

| 探针 | 形状 | 编译 | `Provider === ctx` | 跨 `Ctx<any>` 写入共享 |
|---|---|---|---|---|
| `probe7` | 非泛型 + 循环引用 + `_currentValue` | 零警告 | `true` | `true` |
| `probe2` | 单布局（`unknown` 值槽）+ 循环引用 + 跨 `Ctx<any>` | 零警告 | `true` | `true` |
| `probe3` | 泛型 `_currentValue: T` + 循环引用 + 跨 `Ctx<any>` | **SC2021 报错** | 无法运行 | — |
| `probe6` | 单布局 + 仅一个带 `T` 的 phantom 字段 `__type?: T` | **3 个 SC6001** | `false` | `false` |

可见触发条件是**跨布局转换**：scriptc 要求变量的运行时字段布局在编译期固定，而 `ReactContext<T>` 的 `_currentValue: T`、`Provider: ReactContext<T> | null`、`Consumer: ReactConsumerType<T> | null` 让 `ReactContext<ComboboxContextValue>` 与 `ReactContext<any>` 成为两种布局。把前者传给声明为后者的参数时，scriptc 会新建一份目标布局的拷贝（SC2021 报错 / SC6001 警告），并连自引用一起复制：

```text
error SC2021: declaring a 'Ctx<{ n: number; }>' value as 'Ctx<any>' copies the object,
and the program writes through it: the declared field 'Consumer' is 'Consumer<any> | null'
and the value's field is 'Consumer<{ n: number; }> | null', so a write through the
declared name would reach only the copy
hint: declare the value with the declared type ('Ctx<any>') so both names are the same
object, or make the shape a class
```

实测诊断确认：运行期 `dependency.context` 与 `contexts[0]` 的 `id` 都是 6、都满足 `Provider === 自身`，但 `dependency.context === contexts[0]` 为 `false`——同一逻辑 context 的两份拷贝。于是 `propagateContextChanges` 里的 `dependency.context === context` 一次也没命中，`ComboboxList` 的 lanes 没被标记。

### 为什么不用 class：class 方案撞到另一组 scriptc 限制

按 SC2021 的 hint 把 `ReactContext<T>` 改成 class 后，`ReactFiberConfig.ts` 与 `createContext` 触发 SC2009（递归泛型成员 `Consumer._context.Consumer` 不可编译）、SC2001、SC1090（`Object | null | undefined` 类字段不支持）。把字段改成 `unknown` 单布局后虽能编译，但跨 `ReactContext<any>` 调用类方法时又触发运行期类标签断言失败。因此 class 不是这个递归泛型形状的可行路径。

### 最终写法：单布局运行时 + phantom unique symbol 保留 `T`

`T` 只要不进入对象运行时布局，就不会发生跨布局复制。把 `ReactContextBase` 的运行时字段全部固定（值槽用 `unknown`，`Provider` / `Consumer._context` 指向 `ReactContext<any>`），`T` 仅挂在 `unique symbol` phantom 键上：

```ts
declare const REACT_CONTEXT_TYPE_TAG: unique symbol;
export type ReactContextBase = {
  id: number;
  $$typeof: symbol | number;
  Consumer: ReactConsumerType<any> | null;
  Provider: ReactContext<any> | null;
  _currentValue: unknown;
  _currentValue2: unknown;
  _threadCount: number;
  _currentRenderer?: Object | null;
  _currentRenderer2?: Object | null;
  displayName?: string;
};
export type ReactContext<T> = ReactContextBase & {
  readonly [REACT_CONTEXT_TYPE_TAG]?: T;
};
```

`probe8` 实测零警告零错误：`identity true true`、`read 7`、`propagate match 1`——`===` 与 `_currentValue` 完全恢复官方 React 语义，连整数 id 值表都不需要。据此删除 `ReactContextValues.ts`（含打包副本），恢复 `pushProvider` / `popProvider` / `readContextForConsumer` / `checkIfContextChanged` 的官方 `_currentValue` / `_currentValue2` 读写，恢复 `propagateContextChanges` 的 `dependency.context === context`，并把 `HostTransitionContext` 从 `any` 改为静态 `ReactContext<any>`（避免 `any` 动态字段访问与静态槽位不一致）。两份 `vendor/react-ts` 与 `packages/react/scriptc/vendor/react-ts` 已同步。

> 期间曾先用整数 id 值表（`ReactContextValues.ts` + 按 `id` 比较 / 读写）打补丁，能解决传播但绕过而非消除对象身份问题；单布局方案是更贴合 scriptc 对象模型的正式写法。


验证：Combobox 初始 / `zz` / `Al` 三态与 Bun 平均像素差均为 **0.0000**（差异>20 像素数 0）；8 场景稳态回归与切换前完全一致（6 场景 0.0000，Button 0.0283，Basics 0.0656）；`tsc --noEmit` 通过；`scriptc coverage examples/dashboard.tsx` 静态率 99%（14257/17625），SC2021 归零、无 context 相关 SC6001；dashboard 与 counter 启动无运行时错误。

## 7.23 移植 React 去 `any`：1153 处清零 + `noImplicitAny` 固化

审计发现 `vendor/react-ts` 的 191 个 TS 文件中有 92 个含 `any`：769 行、1153 处（863 处类型注解、289 处 `as any`），其中 `ReactFiberConfig.ts` 单文件 462 处（自动生成 host-config 桥接层），`ReactFiberHooks.ts` 84 处。对照之下，自研的 `packages/react/src/reconciler/host-config.ts`（613 行）`any` 为 0。

清理方式（非简单换皮）：

* 异构槽位统一用 `unknown` + 局部精确断言（`Fiber.stateNode` / `memoizedState` / `pendingProps` / `type` 等按 tag 判别后断言为目标类型），`ReactSharedInternalsClient` 改为 `SharedStateClient`，`ReactClassUpdater`、`PanReconciler`、`JsxFactory`、`assign`、`objectIs`、`ReactNoopUpdateQueue` 均给出精确签名。
* `ReactFiberConfig.ts` 的 46 个委派函数按 `host-config.ts` 的真实方法签名精确类型化；`configureHostConfig` 与 `activeHostConfig` 保持 `Record<string, unknown>` 动态索引，委派处用 `typeof candidate === "function"` 守卫后再断言函数签名。
* `vendor/react-ts/tsconfig.json` 将 `noImplicitAny` 从 `false` 改为 `true`，并修掉 34 处隐式 `any`，从制度上防止回潮。
* 同步 `packages/react/scriptc/vendor/react-ts` 副本。

**关键坑**：曾把 `activeHostConfig` 声明为含 48 个函数成员的 `HostConfig` 接口（想让委派点完全类型安全），`tsc` 与 `scriptc build` 均通过，但 counter 在 `[pan] mount complete` 后稳定段错误（3/3 复现）。二分实验确认根因就是该接口：scriptc 为 `activeHostConfig` 生成静态记录布局，而运行时注入的 `hostConfig` 来自 JS 侧，跨布局读函数指针崩溃。改回 `Record<string, unknown>` 动态索引 + 局部 `typeof` 守卫后恢复稳定。

验证：`vendor/react-ts` 中类型位置 `any` 归零（仅剩 1 处英文报错文本里的 "any number"）；`tsc --noEmit --noImplicitAny` 0 错误；`scriptc coverage examples/counter.tsx --coverage=reached --fail-on=blockers` 11092/11092（100% 静态、0 blocker）；`scriptc build` counter（36 MB）与 dashboard（39 MB）通过，Xvfb 下均 `mount complete` 后持续运行无崩溃。

## 7.24 全仓去除 `@ts-nocheck`：138 处清零

清理前全仓共 138 个 `@ts-nocheck`：`vendor/react-ts` 66 个、`packages/react/scriptc/vendor/react-ts` 66 个、非 vendor 6 个（4 个测试文件 + `packages/native/index.js` / `index.cjs` 两个 NAPI-RS 生成文件）。

删除 `vendor/react-ts` 的 66 个后暴露 1649 个此前被类型检查旁路掩盖的真实错误。修复方式（严格类型，不新增 `any`）：

* 用 TypeScript AST 诊断定位而不是按文本 receiver 批量替换，避免自动断言破坏函数参数括号与生成 800 字符括号链；逐个重写被断言链弄坏的 `ReactLazy.ts`、`ReactFiberTransition.ts`、`ReactFiberWorkLoop.ts`、`ReactFiberHooks.ts`、`ReactChildren.ts`。
* `globals.d.ts` 补齐全局类型别名（HostNode / PanContainer / MutationRenderer / `ErrorConstructor.prepareStackTrace` 等）与 react-server stub；`DynamicValue` 从「递归索引 + 可调用交叉类型」精简为纯递归索引，消除 SC2016（类型映射超过 50 万步），剩余 7 处调用改为精确函数签名。
* `ReactTestSelectors.ts` 中 `selectorToString` 全部分支都返回 `string`，返回类型从 `string | null` 收紧为 `string`，消除最后 2 处 SC0001。
* scriptc 不支持的构造改为等价静态写法：`.bind` → 闭包（`ReactFiberHooks.ts` 的 `dispatchActionState`、`ReactFiberWorkLoop.ts` 的 `completeRoot`）、spread 调用 → 固定 4 参转发（`mountEvent` / `updateEvent`）；`{} as Transition` → 写全 5 个必填字段的字面量，消除 LLVM 后端 `SC3001 partialRecordAssertion:cyclic`。
* `ReactFiberAsyncAction.ts` 的 `chainThenableValue` 返回单布局 `ChainedThenable<T>`，消除 `Thenable<T>` 五臂联合转换的 SC2003 及通过断言写入不存在字段的 SC1090。
* 非 vendor 的 4 个测试文件直接删除 `@ts-nocheck`；`packages/native/index.js` / `index.cjs` 中 26 个 `try` 块的 `const binding` / `bindingPackageVersion` 按目标三元组改名（`binding_linux_x64_gnu` 等），解决 scriptc 把它们当作重复标识符的 26 个 SC0001（保留生成文件其余内容与版本校验逻辑不变）。

验证：全仓 `@ts-nocheck` 为 **0**，`vendor/react-ts` 类型层面 `any` 为 **0**；`vendor/react-ts` `tsc -p tsconfig.json --noEmit --noImplicitAny` **0 错误**；`scriptc coverage examples/counter.tsx --coverage=reached --fail-on=blockers` **11094/11094（100% 静态、0 blocker）**；`scriptc build` counter（38 MB）与 dashboard（41 MB）均 **0 error**；Xvfb 下 counter 点击两次数字 `0 → 2`、dashboard 正常渲染 `mount complete` 无崩溃；`cargo test` **23/23** 通过。

## 7.25 升级 ScriptC 0.6.1

ScriptC 0.6.1 于 2026-12-30 发布（npm `latest` / `next`）。本仓库把 `cli/package.json`、`.github/workflows/native-ffi.yml` 与 `package-lock.json` 中的 `scriptc` 从 `0.6.0` 统一升到 `0.6.1`（§7.18 中 0.11.0 发布时的历史表格保留原值）。

**新诊断与修复**：0.6.1 新增 `SC2018` blocker，拒绝 `null as unknown as HostNode` 这种把 `null` 塞进不可空槽位的双重断言（Node 会擦除断言并保留 `null`，直到使用时才失败）。`ReactFiberHydrationContext.ts:236` / `:246` 的 `claimNextHydratableActivityInstance` 与 `claimNextHydratableSuspenseInstance` 在 `throwOnHydrationMismatch(fiber)` 之后原有不可达的 `return null as unknown as HostNode`。将 `throwOnHydrationMismatch` 返回类型标为 `never`，并把死返回改为 `throw HydrationMismatchException`（与前一行抛出的异常完全相同），语义不变且无 `null` 进入不可空槽位；同步 `packages/react/scriptc/vendor/react-ts`。

验证（0.6.1）：`vendor/react-ts` `tsc --noEmit --noImplicitAny` 0 错误；`scriptc coverage examples/counter.tsx --coverage=reached --fail-on=blockers` **11094/11094（100% 静态、0 blocker）**；`scriptc build` counter（38.1 MB）与 dashboard（41.0 MB）均 0 error；Xvfb 下 counter 点击两次 `0 → 2`、dashboard `mount complete` 无崩溃，与 0.6.0 构建产物截图 **像素差 0**（counter 点击后与 dashboard 首帧均逐字节一致）；`cargo test` 23/23 通过。

## 7.26 在 0.6.1 下重测历史绕过：2 项可恢复，其余仍需保留

升级 0.6.1 后，对 §7.2–§7.25 中为绕过编译器限制而做的妥协逐项做最小探针 + 真实构建/运行对照，结论如下。

### 可恢复并已落地

1. **`activeHostConfig` 精确 `HostConfig | null` 接口 + 去掉 47 处 `unknown`/`typeof`/断言守卫**（`ReactFiberConfig.ts`）。0.6.0 下该精确接口会在 `[pan] mount complete` 后稳定段错误（3/3，§7.23）；0.6.1 下 3/3 稳定运行，委派函数改为 `const fn = activeHostConfig.<name>; if (fn !== undefined) fn(...)`，两份 vendor 副本合计净减 184 行。counter 点击 `0 → 2` 与 0.6.1 基线像素差 0。
2. **恢复官方 `dispatchActionState.bind(null, ...)`**（`ReactFiberHooks.ts`，对应 0.6.0 `bind/call/apply work on dynamic function values`）。最小探针证实 `.bind` 绑定的对象参数按引用共享（`BOUND_RESULT 2 ORIGINAL 2`，未被跨布局复制）；同时消除了此前闭包捕获模块级 `currentlyRenderingFiber` 变量而非 mount 时 fiber 快照的语义偏差。TypeScript 侧需对泛型函数做局部具体化断言以通过 `TS2345`。

### 实测 0.6.1 仍未修复，必须保留

| 绕过 | 0.6.1 实测证据 |
|---|---|
| Context 单布局运行时 + phantom unique symbol（`ReactTypes.ts`） | 恢复官方 `_currentValue: T` / `Provider: ReactContext<T> \| null` 并移除 phantom 后，`tsc`、coverage、build 与 dashboard 首帧均通过，但点击触发 `TooltipTrigger must be used inside Tooltip`（context 值在重渲染时跨布局复制丢失）；带 phantom 版同样点击全程无异常 |
| `{} as Transition` → 写全 5 个必填字段（`ReactStartTransition.ts` / `ReactFiberHooks.ts`） | coverage 阶段通过，LLVM 后端仍报 2 处 `SC3001 partialRecordAssertion:cyclic`（`Transition._updatedFibers: Set<Fiber>` 与 Fiber 构成引用环） |
| `mountEvent` / `updateEvent` 固定 4 参转发 | 泛型 rest spread 报 `SC1090: spread arguments are not supported yet (instantiating 'updateEvent' with <unknown, unknown, unknown>)`（非泛型的固定 tuple spread 探针可通过，说明限制仅在泛型实例） |
| `completeRoot` 闭包替代 `.bind` | 16 参 `completeRoot.bind(null, ...)` 报 `SC1090: variadic function values stored as '() => void' ... can call it with more than the 0 arguments`（4 参 `dispatchActionState.bind` 无此问题） |
| 自定义 `ReactIterable` 替代标准 `Iterable` | 标准 `Iterable<number>` 进联合不再报 `SC9001`，降为 `warning SC6104`（`Iterable<number> arms have no home in a compiled union yet`），静态布局仍不可用，保留自定义协议以维持静态 tier |
| 函数式 `forwardRef`（函数挂 `$$typeof`/`render` 属性） | 对象字面量断言为 callable 仍报 `SC2002: record shapes must match exactly or width-coerce` |
| `DynamicValue` 去掉可调用交叉类型 | 递归索引 + 可调用交叉仍报 `SC2016: mapping the types it reaches takes more than 500000 steps` |
| `Effect.next` + `effectCount` 计数遍历、NAPI 生成文件 `binding` 按三元组改名 | checked-dynamic 跨函数复制未修；原始 `packages/native/index.js` 在 counter 编译图中仍报 26 处 `SC0001: Duplicate identifier 'binding'` |
| `isViewTransitionEnabledInPersistenceMode` 布尔常量直用、`throwOnHydrationMismatch: never` | 前者是 PAN host flag 契约，后者是 0.6.1 自身新增 `SC2018` 所要求的修复，均非编译器绕过 |

回归（0.6.1，恢复 2 项后）：`vendor/react-ts` `tsc -p tsconfig.json --noEmit --noImplicitAny` 0 错误；`scriptc coverage examples/counter.tsx --coverage=reached --fail-on=blockers` **11053/11053（100% 静态、0 blocker）**；`scriptc build` counter（38.0 MB）与 dashboard（40.9 MB）均 0 error；Xvfb 下 counter 点击两次 `0 → 2`、dashboard 首帧与三次点击均 `mount complete` 无运行时异常，与恢复前基线像素差 **0**；`cargo test` 23/23 通过。

## 7.27 新增 `@ts-pan/solid2`：Solid 2.0 组件库与运行时

保留 `@ts-pan/solid`（Solid 1.9.15）不动，新增独立包 `packages/solid2`（`@ts-pan/solid2@0.11.0`），基于 `solid-js@2.0.6`、`@solidjs/universal@2.0.6`、`@solidjs/signals@2.0.6`、`babel-preset-solid@2.0.0-rc.2`。组件覆盖 Button、Select、Combobox、Dialog、Tooltip、FloatingLayer、Motion、AnimatePresence，并新增 `examples/solid2/counter.tsx` 与 `examples/solid2/dashboard.tsx`。

### 构建脚本：TypeScript 取代 `.mjs`

`scripts/solid2-scriptc.ts` 用 `tsx` 执行（不再有 `scripts/solid2-scriptc.mjs`）：用 2.0 Babel 预设以 `generate: "universal", moduleName: "@ts-pan/solid2"` 预编译 `.tsx` 到 `examples/solid2/generated/*.js`，并生成 `examples/solid2/generated/solid2-runtime.js`（与 `@ts-pan/solid2` 内嵌 vendor 共享同一 `@solidjs/signals` 实例，避免 scriptc 把裸 `solid-js` 视为 Node island `SC8005`）。`examples/package.json` 新增 `solid2-counter` / `solid2-dashboard`，根 `package.json` 新增 `build:solid2` 并把 `@ts-pan/solid2` 加入 `release` 清单。

### Solid 2.0 API 迁移与 vendor 补丁

* API：`Context.Provider` → `<Context value>`；`createContext<T>()` → `createContext<T | null>(null)`；`splitProps` → `omit` + 本地 `pickProps`（`src/components/props.ts`）；`mergeProps` → `merge`；`createRenderEffect` → `createEffect(compute, apply)`；`solid-js/universal` → `@solidjs/universal`；JSX 类型改由 `src/jsx-runtime.ts` 提供。
* `packages/solid2/vendor` 内嵌 Solid 2.0 运行时与 universal 源码，scriptc 补丁：`Object.prototype.*` / `Reflect.ownKeys` → `Object.hasOwn` / `Object.getOwnPropertyDescriptor` / `Object.getOwnPropertyNames + Symbols`；`MockPromise` / `subFetch` SSR stub；`Symbol("context")` 常量描述消除 `SC2020`；`release()` void 真值判断改写；`SUPPORTS_PROXY = false` 走 `merge`/`omit` 纯对象 fallback，消除 Proxy over class instance 的 `SC1090`。
* `createHostElement(type, staticProps?)` 应用 Babel 2.0 预设传入的静态 props，修复首帧空白。

### 本次真实构建/运行暴露的 5 个 ScriptC 0.6.1 限制与修复

1. **类型别名与导出函数同名破坏 import 绑定**：`export type ComboboxValue` 与 `export function ComboboxValue` 同名时，dashboard 中引用导入的 `ComboboxValue` 报 `the reference to 'ComboboxValue' (a binding form with no lowering) [SC1090]`；类型改名为 `ComboboxSelection` 后消失。
2. **带参数 `.bind` 丢失 `this`**：`vendor/signals/map.js` 的 `updateKeyedRows.bind(this, t, e)` / `updateRepeatRows.bind(this, t, e)` 使 `this` 变为 `undefined`（`Cannot read properties of undefined (reading 'ft')`）；改为闭包显式传 `mapState` 参数（与 React `completeRoot.bind` 的既有绕过同类）。
3. **`onSettled` 回调在静态编译下未执行**：`DismissableLayer` 的 `onSettled(() => pushDismissLayer(...))` 从不运行，导致 Escape 无法关闭 Dialog/Tooltip；改为组件体内直接 `pushDismissLayer` + `onCleanup`，`SelectItem` 同样改为直接 `onCleanup(state.register(...))`。
4. **`StyleDesc.padding` 为 `f64`**：dashboard 示例的 `padding: "0 14"` 字符串 shorthand 使整条 `setStyle` 反序列化失败（按钮无背景/高度）；改为数字 `padding: 14`。
5. **`ComboboxValue` 空串**：`value ?? placeholder` 在受控值为 `""` 时不回退；改为 `null | undefined | ""` 均回退 placeholder。

### 回归

* `packages/solid2` `npm run build` 与 `scripts/tsc --noEmit` 均 0 错误。
* `scriptc coverage --coverage=reached --fail-on=blockers`（带 `--ffi`）：Solid 2.0 counter **6254/6255（99%，0 blocker）**、dashboard **7273/7274（99%，0 blocker）**；React counter **11053/11053（100%、0 blocker）**、React dashboard **11808/11810（99%、0 blocker）**；Solid 1.9 counter **1416/1416（100%、0 blocker）**。
* 5 个 `scriptc build --ffi` 产物（React counter/dashboard、Solid 1.9 counter、Solid 2.0 counter/dashboard）均 0 error，Xvfb 下启动与点击全部 `CLEAN`。
* Solid 2.0 counter 点击两次 `0 → 2`；dashboard 首帧布局正常，Button `count: 0 → 2`、Select/Combobox/Dialog/Tooltip 浮层、Escape 关闭、FloatingLayer、motion 均截图验证。
* `cargo test` **23/23** 通过。

## 7.28 自检修复：Solid 2.0 发布与测试一致性

对 `90f2988` 做全量自检后修复 5 处遗漏：

1. `.github/workflows/publish.yml` 增加 `Publish @ts-pan/solid2` 步骤，与根 `package.json` 的 `release` 清单对齐（此前 tag 触发的 CI 只发布 5 个包，漏掉 solid2）。
2. `packages/solid2/package.json` 删除 `devDependencies` 中与 `dependencies` 重复的 `@solidjs/universal`，同步 `package-lock.json`。
3. `examples/package.json` 补齐 `"@ts-pan/solid2": "file:../packages/solid2"` 依赖声明，与 `@ts-pan/solid` 对齐。
4. 补齐 `packages/solid2/fixtures/consumer` 5 个文件（`consumer.test.ts` 引用该目录但此前不存在），包路径对齐 `@ts-pan/solid2`。
5. `packages/solid2/src/__tests__/consumer.test.ts` 的 tarball 测试此前打包 `packages/solid` 并声明 `solid-js: 1.9.15`，改为 `packages/solid2` 与 `solid-js: 2.0.6`；断言强度不变。

复验：`packages/solid2` `npm run build`、`scripts/tsc --noEmit` 0 错误；Solid 2.0 counter/dashboard coverage 6254/6255、7273/7274（99%，0 blocker），`scriptc build --ffi` 与 Xvfb 启动/点击 `CLEAN`；`cargo test` 23/23。

### 已知环境限制（未改动）

* `packages/solid2` 与 `packages/solid` 的 `npm test` 在本地均因缺少 NAPI 原生模块（`pan-native.linux-x64-gnu.node` / `@ts-pan/native-linux-x64-gnu`）在 import 阶段失败，属既有环境限制；ScriptC 静态 FFI 产物不依赖该模块。
* `scripts/solid-scriptc.mjs`（Solid 1.9 构建脚本）与 `packages/native/browser.mjs`（NAPI loader）仍为 `.mjs`；Solid 2.0 新脚本已全量使用 TypeScript。
* `packages/react`、`packages/solid`、`packages/solid2` 的 `repository.url` 仍为历史 `remorses/gpuix`，`native-ffi`/`native`/`cli` 为 `robertpanvip/gpuix-scriptc`；未在本轮改名。

## 7.29 修复 CI 发布构建顺序与 npm 分阶段发布状态

* 首次 `Publish to npm`（run `52908092572`）在 `npm run build` 的 `build:react` 阶段失败：干净 checkout 上 `packages/native/dist` 未生成（被 `.gitignore` 忽略），`@ts-pan/native/automation`、`@ts-pan/native/host` 类型声明缺失，导致 `packages/react` 的 `tsc` 级联报错。根 `package.json` 新增 `build:native-js`（`cd packages/native && npm run build:js`），插入 `build:native` 与 `build:react` 之间；本地清空全部 `dist` 后 `npm run build` 验证 0 错误（提交 `0809af7`）。
* 重跑 `Publish to npm`（run `52908830608`）全部步骤成功，6 个 `@ts-pan/*@0.11.0` 包（`native-ffi`、`native`、`react`、`solid`、`solid2`、`cli`）均已提交至 npm registry，日志逐一确认 `+ @ts-pan/<pkg>@0.11.0`。
* 曾把 registry 上的 `0.0.0-stage` 与短暂 404 误判为 Staged publishing 待审批队列；实测所有包无需人工批准即正式上线，`0.0.0-stage` 只是首次创建包名时生成的占位版本，404 是 npm 新包名/新版本的处理延迟（约 1–5 分钟）。

## 7.30 命名对齐与 JSX runtime 去原生 React

按最终包约定对齐 Solid 版本命名：`@ts-pan/solid` 默认对应 Solid 2.0，`@ts-pan/solid1` 对应 Solid 1.9。

* 目录迁移：`packages/solid2` → `packages/solid`（`@ts-pan/solid@0.12.0`，因 npm 上 `0.11.0` 已是旧 1.9 内容）；原 `packages/solid` → `packages/solid1`（`@ts-pan/solid1@0.11.0`）；`examples/solid2` → `examples/solid`，原 `examples/solid` → `examples/solid1`。
* 构建脚本全量 TypeScript：`scripts/solid-scriptc.ts`（2.0）、`scripts/solid1-scriptc.ts`（1.9，由原 `.mjs` 转为严格 TS），`examples/package.json` 的 `solid-counter` / `solid-dashboard` 指向 2.0，`solid1-counter` / `chat-solid1` 指向 1.9。全仓构建脚本不再有 `.mjs`（仅剩 NAPI loader `packages/native/browser.mjs`）。
* 根 `package.json`：`build` 顺序 `build:native` → `build:native-js` → `build:react` → `build:solid` → `build:solid1`；`release` 清单更新为 6 包（含 `solid1`，移除 `solid2`）。
* `@ts-pan/react` JSX runtime 去原生 React：`jsx-runtime.js`、`jsx-dev-runtime.js` 与对应 `.d.ts` 不再 re-export `react/jsx-runtime` / `react/jsx-dev-runtime`，改为 `vendor-jsx.js`（由 `esbuild` 从 `vendor/react-ts/react/jsx-runtime.ts` 打包生成的 2.9 KB 静态实现，零外部导入）与本地 `vendor-jsx.d.ts` / `JSX` 类型声明；`packages/react/package.json` 的 `build` 与 `files` 同步。全仓 JSX runtime 不再导入 npm `react`。
* `.github/workflows/publish.yml` 改为幂等单循环发布：支持 `only` 输入单包发布，发布前检查目标版本是否已存在，跳过已上线版本（解决 `@ts-pan/native-ffi@0.11.0` 未上线且重跑全量会与已发布版本冲突的问题）。

### 回归

* 全量 `npm run build`、`scripts/tsc --noEmit` 0 错误；`cargo test` 23/23。
* coverage（带 `--ffi --coverage=reached --fail-on=blockers`）：React counter **11104/11104（100%）**、React dashboard **11859/11861（99%）**、Solid 2.0 counter **6254/6255（99%）**、dashboard **7273/7274（99%）**、Solid 1.9 counter **419/420（99%）**。
* 5 个 `scriptc build --ffi` 产物 Xvfb 启动与点击全部 `CLEAN`。

## 7.31 最终 npm 发布核验

官方 registry 实时核验六个包全部正式上线（无 staged 待审批）：

| 包 | 版本 | unpacked |
|---|---|---|
| `@ts-pan/native-ffi` | `0.11.0` | 60,034,576 B |
| `@ts-pan/native` | `0.11.0` | 615,138 B |
| `@ts-pan/react` | `0.11.1` | 2,162,476 B |
| `@ts-pan/solid` | `0.12.0`（Solid 2.0） | 1,449,590 B |
| `@ts-pan/solid1` | `0.11.0`（Solid 1.9） | 200,900 B |
| `@ts-pan/cli` | `0.11.0` | 37,169 B |

隔离 `npm install` 验证：`@ts-pan/solid@0.12.0` 描述为 Solid 2.0 renderer/component kit，`@ts-pan/solid1@0.11.0` 为 Solid 1.9；`@ts-pan/react@0.11.1` 的 `jsx-runtime.js` / `jsx-dev-runtime.js` 仅导出本地 `./vendor-jsx.js`（3004 B），不导入原生 `react`。注意 `@ts-pan/solid` 与 `@ts-pan/solid1` 的 `solid-js` peer 范围互斥，需分别安装；Node 直接 `import` 两个 Solid 包会因缺少 NAPI `.node` 报 `Cannot find native binding`，属既有环境限制，ScriptC 静态 FFI 产物不依赖该模块。

## 7.32 Solid 构建链改为 TSX → TS（保留全部类型信息）

`babel-preset-solid` 只包装 `@dom-expressions/babel-plugin-jsx`，本身不剥离 TypeScript 类型；此前脚本额外加了 `@babel/preset-typescript` 才把 TSX 编译成了 JS。现在两个脚本只启用 `parserOpts: { plugins: ["typescript", "jsx"] }` + Solid JSX preset，输出 `.ts`：

* `scripts/solid-scriptc.ts`（Solid 2.0）：`examples/solid/counter.tsx` → `examples/solid/generated/counter.ts`，`dashboard.tsx` → `dashboard.ts`。
* `scripts/solid1-scriptc.ts`（Solid 1.9）：`examples/solid1/counter.tsx` / `chat.tsx` → `examples/.scriptc/generated/counter.ts` / `chat.ts`。
* `examples/package.json` 四个 Solid 脚本与 `examples/solid/tsconfig.json` 的 `include` 同步改为 `.ts`；保留的 `solid-runtime.js` / `solid-scriptc.js` 是 vendor 运行时源码复制，不是 TSX 编译产物。

带 `interface`、泛型、元组与 props 类型注解的 TSX 探针验证：输出 TS 完整保留这些类型，JSX 降级仍为 Solid 细粒度 `_$createElement` / `_$insert` / `_$effect` / `_$setProp`。

### 回归

* coverage（带 `--ffi --coverage=reached --fail-on=blockers`）：Solid 2.0 counter **6254/6255**、dashboard **7273/7274**、Solid 1.9 counter **1414/1414**，与 JS 产物完全一致（0 blocker）。
* 5 个 `scriptc build --ffi` 产物 Xvfb 启动与点击全部 `CLEAN`；`scripts/tsc --noEmit` 0 错误；`cargo test` 23/23。
* 已知既有问题：`examples/.scriptc/generated/chat.ts` 含 28 处 SVG 默认导入（`SC1012`），在 TS 与 JS 产物下都不可编译，与本次改动无关。

## 7.33 `@ts-pan/solid` 纯 TS / 零 JS / 零实现 `any`

按“TS 必须导入 TS、包内不能有 JS、实现不能有 `any`”的要求，把 `@ts-pan/solid` 的 `dist` 与 vendored Solid 2.0 运行时全量转为 TypeScript：

* `packages/solid/package.json`：`main` / `exports` / `types` 全部指向 `./dist/*.ts`；新增 `./solid-runtime` 导出与 `"imports"` 映射（`#solid*` → `dist/vendor/**/*.ts`）；`files` 收敛为 `["dist", "LICENSE"]`，`build` 改为 `npx tsx ../../scripts/solid-pkg-build.ts`。
* `scripts/solid-pkg-build.ts`：从 `src/**/*.ts` 原样保留类型输出 `.ts`，相对导入 `.js` → `.ts`，注入 `/// <reference path=".../vendor-ambient.d.ts" />`；复制 `vendor/**/*.ts` 到 `dist/vendor` 并生成 `dist/package.json`（`"type": "module"` + `"imports"`）。当前产出 22 个包实现 `.ts` + 49 个 vendored `.ts`。
* `packages/solid/vendor-ambient.d.ts` + `packages/solid/tsconfig.json`：`#solid*` 在 TypeScript 侧通过 ambient 声明映射到 `@ts-pan/solid-types/*` 上游 `.d.ts`，ScriptC 侧走 `"imports"` 到 `.ts` 实现，两侧同时严格类型检查通过。
* vendored 运行时去 `any`：全部 `any` 替换为 `unknown`，动态读取/写入/自增收敛到 `vendor/solid2-signals/dyn.ts`；显式 `self` 参数替代普通函数中的 `this`，`Object.defineProperties` 改 `withGetters` + `Object.defineProperty`，`GlobalQueue` 改对象字面量，避免 ScriptC 0.6.1 TS 模式的 SC1090/SC2001/SC2009/SC2020 等 blocker。

ScriptC 0.6.1 TS 模式下的三处关键运行时修复：

1. **点击事件不更新**：`dynPostInc` 等 helper 在 `unknown` 参数下写入不写回原对象，导致 `runHeap` 游标卡死；改为调用点直接写回类型化字段后，counter 连续点击恢复正常。
2. **context 传递失败**：ScriptC 对间接 `createComponent(Comp, props)` 插入 `fn_adapt` 检查转换，提前求值 Solid 的惰性 `get children()` getter，使组件体（如 `Tooltip`）在 provider 建立前就被跳过，`TooltipTrigger` 报 `TooltipTrigger must be used inside Tooltip`。`scripts/solid-scriptc.ts` 在 TSX → TS 降级后，把静态可识别的 `_$createComponent(Ident, props)` 内联为 `Ident(props)`（动态组件表达式仍走 `_$createComponent`），等价于 `#solid` 的 `untrack(() => Comp(props || {}))`，保持 getter 惰性。
3. **checked conversion 收紧**：`Show`/`For` 的 props 透传改 `as never`；`graph.ts` 的 subscriber 链字段 `t: null as unknown`；`dynLen` 用 `unknown[]`；`src/universal.ts` 的 `insertNode` 接受 `anchor: unknown` 并归一化 `null`；`setContext` 使用递增数字 context id。

### 回归

* `dist/*.js` = 0，`examples/solid/generated/*.js` = 0，`dist` 实现代码 `any` = 0，临时探针 = 0。
* `npx tsc --noEmit -p packages/solid/tsconfig.json` 与 `examples/solid/tsconfig.json` 均 0 错误。
* coverage（`--ffi --coverage=reached --fail-on=blockers`）：Solid 2.0 counter **5649/5649（100%）**、dashboard **6617/6617（100%）**，0 blocker。
* `/tmp/pan_counter_v1` 与 `/tmp/pan_dashboard_v1` Xvfb 启动与点击回归 CLEAN：counter 连续 3 次点击数字递增；dashboard 完整渲染，Click me 计数递增、Open dialog 弹窗正常，无异常日志。
* 已知范围说明：vendored 上游 `.d.ts` 声明中仍保留上游 `any`（约 487 处），实现代码零 `any`。
