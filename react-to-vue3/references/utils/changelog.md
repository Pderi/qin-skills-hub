# Utils 变更记录

## v2.1

### Critical 修复

1. **validateKspCode defineProps/defineEmits** — 使用 regex `/\bdefineProps\s*\(\s*\{/` 与 `/\bdefineEmits\s*\(\s*(\[|\{)/` 区分运行时声明与类型声明，修复原 `includes` 逻辑不生效的问题。
2. **validateKspPath PascalCase** — 修复外层条件导致小写组件名未被检测的问题。
3. **validateKspNaming emit** — 修复 camelCase 事件名误判；支持 `update:xxx`。
4. **matchSimplePattern** — 转义除 `*` 外的正则特殊字符，避免 pattern 注入。

### 逻辑修复

5. **Cache.hitRate** — 基于 `_totalHits` / `_totalMisses` 计算命中率。
6. **BatchFS.diffFiles** — 正确区分 added/modified/deleted；支持 `filePath`；处理空内容。
7. **importPrettier** — 优先动态 `import()`，回退 `require()`，兼容 ESM/CJS。
8. **KSP_DIRECTORY_MAP** — 同步 `src/hooks/`、`src/svg-icon/`，与 ksp-spec v2.1 对齐。

### 增强

9. **KspConfig** — `validateKspCode` 第三参支持 `excludedRules`、`customRules`。
10. **Common** — 新增 `screamingSnakeCase`、`convertNaming`。
11. **FileSystem** — 新增 `ensureDir`、`stat`。
12. **BatchFS** — 新增 `formatFiles`。
13. **KspValidator** — 新增 `inferCodeTypeByPath` 与 `enforceKspFileCompliance`，用于“写前 ksp-spec 硬门禁”统一实现，供各迁移 Skill 复用。
