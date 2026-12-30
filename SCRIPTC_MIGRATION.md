# GPUIX → Node + scriptc + TypeScript 7.1 + 原生 FFI 移植说明

本目录是 `remorses/gpuix` 的完整移植副本：去除 Bun 运行时与构建依赖，改用 Node.js + `scriptc 0.6.0` + TypeScript 7.1.2；把 `facebook/react` 官方源码转换为严格静态 TypeScript 后，按 gpuix 的 `hostConfig → NativeRenderer → GPUI` 路径接入 `@gpuix/react`；并用 **scriptc 原生 FFI + C ABI 静态库** 替代 napi-rs `.node` 动态加载。

## 1. 交付结构

| 路径 | 内容 |
|---|---|
| `packages/*`、`cli`、`examples`、`example-app`、`disktree`、`website`、`hermes` | GPUIX 完整源码（已去 Bun） |
| `vendor/react-ts/` | React 官方源码 Flow→TS 静态化产物（185 个 `.ts` 文件），含 `CONVERSION_REPORT.md` |
| `vendor/react-ts/index.ts` | 静态版 React 入口，导出 `React`、`Reconciler`（`ReactReconciler` 工厂） |
| `vendor/react-ts/react-reconciler/src/ReactFiberConfig.ts` | GPUI 对齐的静态 hostConfig：24 个类型 + 150 个固定签名导出 + `configureHostConfig` 桥接 |
| `packages/native-ffi/` | **原生 FFI 层**：`gpuix_ffi.h`、`gpuix_ffi.c`（离线参考）、`src/lib.rs`（C ABI）、`src/retained.rs`（mutation 协议）、`src/gpui_view.rs`（开源 GPUI 桥接）、`ffi.linux-x64-gnu.json`、`index.d.ts`、`build.sh` |
| `packages/native/js/ffi.ts` | `@gpuix/native` 的 C ABI 后端，实现 `GpuixRenderer` 协议并导出 `isTerminal` |
| `packages/react/scriptc/tsconfig.json` | scriptc 专用配置，通过 `paths` 把 `@gpuix/native` 指向 FFI 后端；与 `packages/react/tsconfig.json`（tsc 类型检查 0 错误）隔离 |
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
  → configureHostConfig(hostConfig)  (48 个方法委托到 @gpuix/react hostConfig)
  → vendor/react-ts/react-reconciler/src/ReactFiberConfig.ts  (静态默认 GPUI hostConfig)
  → container.renderer.flushMutations() / MutationRenderer
  → @gpuix/native/host → createMutationQueue → applyBatch(JSON)
  → packages/native/js/ffi.ts  (signature-only declare function 直接调用)
  → --ffi ffi.linux-x64-gnu.json  → libgpuix_ffi.a  (C ABI 静态链接)
  → Rust #[unsafe(no_mangle)] extern "C" 适配层
  → retained tree → gpui 0.3.0 / gpui_platform 0.3.0 (crates.io 独立开源 GPUI)
```

`ReactFiberConfig.ts` 导出 24 个类型与 150 个固定签名运行时函数，未注入 hostConfig 时直接使用 `MutationRenderer` 静态实现；注入 `@gpuix/react` 的 hostConfig 后，48 个核心方法委托到 `packages/react/src/reconciler/host-config.ts`，走真实 `hostNodeStates` → `NativeRenderer` 路径。

`packages/react/scriptc/tsconfig.json` 的 `paths` 把 `@gpuix/native` 指向 `packages/native/js/ffi.ts`，因此经 `packages/react/scriptc/index.ts` 编译时，`@gpuix/react` 与 `runtime.ts` 不再解析到 napi-rs 的 `packages/native/index.js`；Node 环境与原 `packages/react/tsconfig.json` 类型检查仍使用原 napi-rs 入口。静态版 React（`vendor/react-ts`）以 `vendor/react-ts/tsconfig.json` 作为独立编译单元产出 `.o`，再与 FFI 后端目标文件链接——不要混入 `@gpuix/react` 的 TS 程序，否则 tsconfig 类型上下文差异会引入额外 blocker。

## 5. 原生 FFI 设计

scriptc 0.6.0 的官方 Native FFI 支持 `--ffi <manifest.json>`（format 1–7），把 signature-only `declare function` 直接降级为 C ABI 调用，**边界上无 JS 引擎、无运行时符号查找**；官方明确不支持运行时 `dlopen`/`dlsym`，因此 napi-rs 的 `createRequire`/`process.dlopen` 路线无法静态化。

`packages/native-ffi/` 提供完整静态替代：

| 文件 | 作用 |
|---|---|
| `gpuix_ffi.h` | 34 个 C ABI 符号：renderer 生命周期、init/tick、applyBatch、retained foreign 事件与帧唤醒 callback、窗口/焦点/剪贴板/通知/事件轮询 |
| `gpuix_ffi.c` | 离线 ABI 参考实现（`./build.sh --reference`），用于无 GPUI 平台工具链的 CI 验证调用链 |
| `Cargo.toml` | 直接依赖 crates.io 的 `gpui = "=0.3.0"`、`gpui_platform = "=0.3.0"`（`font-kit`/`wayland`/`x11`），`crate-type = ["staticlib"]`；**不依赖 `zed/` 子模块** |
| `src/lib.rs` | 35 个 `#[unsafe(no_mangle)] extern "C"` 符号，对应 `gpuix_ffi.h`；`catch_unwind` 防止 panic 跨 FFI 边界 |
| `src/retained.rs` | GPUIX mutation batch 协议（`createElement`/`destroyElement`/`appendChild`/`insertBefore`/`setStyle`/`setText`/`setEventListener`/`setRoot`/`setKeyboardFocusDim`/`setCustomProp`），返回 destroyed ID |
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
| `scriptc coverage packages/react/scriptc/index.ts --ffi packages/native-ffi/ffi.linux-x64-gnu.json --coverage=full --fail-on=blockers` | **0 error blocker**，退出码 0；`react`、`react-reconciler`、`@gpuix/native`、`@gpuix/react` 全部 static（入口为纯 re-export，故语句数为 0） |
| `scriptc build packages/react/scriptc/index.ts --ffi ... -o /tmp/gpuix_react_ffi_entry` | **成功**，原生可执行文件，退出码 0 |
| `npx tsc --noEmit -p packages/react/tsconfig.json` | **0 错误**（TS 7.1.2） |
| FFI 端到端验证（`FfiGpuixRenderer` + `libgpuix_ffi.a`） | **110 / 110 静态，0 blocker**；编译链接运行通过：init/tick、窗口尺寸、mutation batch 返回 destroyed `2,1`、焦点、剪贴板、帧唤醒回调均正确；产物含 34 个 `gpuix_ffi_*` 符号、**0 个 `napi_*`、0 个 `dlopen`**，仅依赖 libc |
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

## 8. 复现命令

```bash
cd /workspace/gpuix-scriptc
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
  -o /tmp/gpuix_react_ffi_entry

# 无显示服务器时，用 Xvfb 运行链接了真实 GPUI 的 scriptc 可执行文件
xvfb-run -a -s "-screen 0 1280x800x24" /path/to/gpuix-app
```
