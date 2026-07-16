# Mandatory Pre-load（改目标工程代码前）

> 改目标工程代码前，在 **@ `react-to-vue3`** 对话内按序读本包内文档。

## 顺序（不可跳过）

1. **[`references/spec/README.md`](../spec/README.md)** — Code Generation Guardrails（G1–G12、W1–W10）、易错点、Vue SFC / 路由 / API 约定。
2. **[`references/utils/README.md`](../utils/README.md)** — 按需 API；落盘前建议 `validateKspCode` / `formatWithKspSpec`（实现见 `scripts/utils/ksp-utils.ts`，规则来自 spec）。
3. **当前阶段** [`phases/`](../../phases/) 对应 `0N-*.md` + **`phase-manifest.json` 中该阶段 `blockingReads`**（`start`/`resume` 导航 ⬜ 项；convert 含本目录 `README.md` 等）。
4. Agent 改 `src/**` 前执行 `ksp-flow-cli assert-ready`（用户无感）。
5. **其余** 分册按阶段手册 / convert README §3 **按需** Read。
6. **verify 阶段或终验** — [`phases/07-verify.md`](../../phases/07-verify.md) + [`references/verify/`](../verify/)。

## RST（convert / ui-parity / fix / assemble）

必读 [`react_source_strict_truth.md`](react_source_strict_truth.md)（与 convert 阶段共用，禁止跨页臆造 UI）。

## 编排与门禁（对话引导 P0）

- **根 [`SKILL.md`](../../SKILL.md)** — 门禁回复模板、防失忆、分批 convert / ui-parity 话术（**向用户展示时必读**）
- [`agent_boot_protocol.md`](agent_boot_protocol.md) — 各阶段专用模板索引
- [`phases/00-orchestrator.md`](../../phases/00-orchestrator.md) — 编排全文、AUTOPARITY、产物契约
