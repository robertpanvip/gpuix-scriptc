# React 官方源码 → TypeScript/静态语法转换报告

来源：`facebook/react` 主分支 `packages/{react,react-reconciler,scheduler,shared}`
目标编译器：TypeScript 7.1.2 + scriptc 0.6.0
目标渲染器：GPUI（`@gpuix/react` 的 mutation hostConfig → `NativeRenderer` → Rust retained tree）

## 1. 转换结果

| 项目 | 结果 |
|---|---|
| Flow 文件解析 | `hermes-parser@0.36.1`，175/175 成功（React 官方同款解析器） |
| 转换输出 | **185 个 `.ts` 文件，0 转换失败** |
| 主转换方式 | 基于 Hermes AST 的精确 Flow→TS 转换（恢复类型，非类型剥离） |
| TypeScript 7.1.2 检查 | **0 错误**（`vendor/react-ts/tsconfig.json`） |
| scriptc coverage | `15169 / 15169` 静态语句（**100%**），**0 error blocker** |
| scriptc 真实编译 | `scriptc build vendor/react-ts/index.ts --emit=obj` 成功（5.47 MB `.o`） |

早期曾尝试 `@khanacademy/flow-to-ts@0.5.2`（103 个文件保留类型，React 19 新 Flow 语法如 `as` 断言、`+componentStack?: ?string` 解析失败）与 `flow-remove-types@2.317.0`（72 个文件降级为剥离类型）。最终已**全部替换为 Hermes AST 精确转换**，恢复类型信息，消除了类型剥离带来的 dynamic tier 膨胀。

## 2. 静态化改造要点

按 `scriptc 0.6.0` 的对象模型与调用签名约束，对转换产物做了系统静态化：

- **对象形状**：`ReactSharedInternalsClient` 用静态对象字面量初始化，移除 `Object.defineProperties` 动态改形状；`ReactBaseClasses` 从 `Component.prototype.*` 赋值改为静态 `class Component` / `PureComponent`。
- **宿主配置**：`react-reconciler/src/ReactFiberConfig.ts` 生成 24 个类型导出与 150 个固定签名运行时导出（函数参数形态按 React 源码最大实参数统计），对齐 gpuix `MutationRenderer.flushMutations()` 协议，并提供 `configureHostConfig(config)` 桥接 `@gpuix/react` 运行时注入的 hostConfig（48 个方法委托）。
- **编译器不支持的构造**：移除 `Reflect`、`console.createTask`、`Function.prototype.bind`、`arguments`、`eval`、`Object.assign` 泛型重载、`new Array<unknown>` 等；拆分 `Map | WeakMap` 联合接收者、union 属性读取、窄 shape→宽 shape 强转；模块级计数器封装为状态对象以消除 `SC1016` 循环导入。
- **循环依赖**：`ReactClient` / `ReactSharedInternals` 用 re-export 打破；`viewTransitionHostInstanceIdx` 独立为 `ReactViewTransitionState.ts`；`scheduler` 指向本地 fork 消除 npm island。

## 3. 验证命令

```bash
cd /workspace/gpuix-scriptc
npx tsc --noEmit -p vendor/react-ts/tsconfig.json
scriptc coverage vendor/react-ts/index.ts --coverage=reached --fail-on=blockers
scriptc build vendor/react-ts/index.ts --emit=obj -o /tmp/react_ts_final.o
```
