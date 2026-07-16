# 待收敛清单报告模板（AI可迭代）

> 以下为 `ksp-auto-fixer` 生成的待收敛清单报告（AI可迭代）的标准模板。
> 报告文件名：`manual-fix-list.md`
> 保存路径：`{contextPath}/manual-fix-list.md`

---

## 模板

```markdown
# 🔧 迁移待收敛问题清单（AI可迭代）

> 项目路径：{targetPath}
> 生成时间：{timestamp}
> 自动修复统计：{fixedIssues}/{totalIssues} 已修复（成功率 {fixSuccessRate}%）
> 当前未在本轮自动修复完成：{manualIssues} 项
> 建议继续由 AI 迭代：{aiActionableCount} 项

---

## 📊 总览

| 指标 | 数量 |
|------|------|
| 总问题数 | {totalIssues} |
| 已自动修复 | {fixedIssues} |
| 本轮未收敛 | {manualIssues} |
| 建议 AI 继续处理 | {aiActionableCount} |
| 修复成功率 | {fixSuccessRate}% |

### 按严重程度分布

| 严重程度 | 数量 | 说明 |
|---------|------|------|
| 🔴 阻断性 | {blockerCount} | 导致项目无法编译或运行 |
| 🟡 严重 | {criticalCount} | 影响功能正确性或规范合规性 |
| 🟢 警告 | {warningCount} | 代码质量或最佳实践 |

### 按类别分布

| 类别 | 数量 | 自动修复 | 本轮未收敛 |
|------|------|---------|----------|
| {category} | {total} | {fixed} | {manual} |

---

## 🔴 阻断性问题（必须修复）

### 1. {问题标题}

- **文件**：`{filePath}`
- **行号**：{lineNumber}
- **类别**：{category}
- **问题描述**：
  {description}
- **AI可继续处理**：{aiActionable}
- **建议执行方**：{ownerSuggestion}
- **下一步最小动作**：{nextStep}

- **自动修复尝试**：
  - 第1次：{attempt1Result}
  - 第2次：{attempt2Result}
  - 第3次：{attempt3Result}
  - **失败原因**：{failureReason}

- **修复建议**：
  ```{lang}
  // 修改前
  {beforeCode}

  // 修改后
  {afterCode}
  ```

- **修复步骤**：
  1. {step1}
  2. {step2}
  3. {step3}

---

## 🟡 严重问题（建议修复）

### 1. {问题标题}

- **文件**：`{filePath}`
- **行号**：{lineNumber}
- **类别**：{category}
- **问题描述**：
  {description}

- **修复建议**：
  ```{lang}
  // 修改前
  {beforeCode}

  // 修改后
  {afterCode}
  ```

---

## 🟢 警告问题（建议改进）

### 1. {问题标题}

- **文件**：`{filePath}`
- **行号**：{lineNumber}
- **类别**：{category}
- **问题描述**：
  {description}

- **建议**：
  {suggestion}

---

## 📝 收敛确认记录

> 默认建议先由 AI 分批迭代处理；仅在需要业务决策时再人工介入。

| # | 文件 | 问题 | 建议执行方 | 收敛状态 | 说明 |
|---|------|------|------------|----------|------|
| 1 | | | AI / Human / Pair | ⬜ 待收敛 / ✅ 已收敛 / ⏭️ 跳过 | |

---

_此清单由 ksp-auto-fixer 自动生成。注意：未收敛并不等于必须人工手改，建议优先由 AI 多轮迭代处理。_
```

---

## 报告生成规则

1. **只有存在本轮未收敛的问题时才生成报告**
2. **阻断性问题存在时**，报告输出后先请求业务方向确认，再由 AI 继续迭代
3. **只有严重和警告问题时**，默认建议直接由 AI 继续迭代处理
4. **报告文件编码**：UTF-8
5. **行号**：尽量精确到行，无法确定时标注大致范围
6. **代码示例**：before/after需包含足够的上下文，让人工能直接定位和修复
7. **修复步骤**：必须具体可操作，不能是模糊描述
8. **执行建议**：每条问题必须给出 aiActionable / ownerSuggestion / nextStep
