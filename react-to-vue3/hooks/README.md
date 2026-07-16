# Hooks（可选）

默认 **不必安装**。用户 @ Skill 并提供路径即可；Agent 见 [`agent_boot_protocol.md`](../references/shared/agent_boot_protocol.md)。

## 严格模式（可选）

在**使用方仓库根**执行：

```bash
node .cursor/skills/react-to-vue3/hooks/install-cursor-hooks.mjs
```

生成 `.cursor/hooks.json`，改码前可拦截「未读当前 `phases/0N-*.md`」。

| 文件 | 作用 |
|------|------|
| `ksp-flow-lib.mjs` | 阅读导航、phases 门禁、ack |
| `ksp-flow-hook.mjs` | sessionStart / Read ack / preToolUse |

`start` 会同步写入 Skill 包内 `ksp-active-migration.json`（供 hook 读最近一次目标路径）。
