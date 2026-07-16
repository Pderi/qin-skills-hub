#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
RMC 存储过程 (.prc) 规范校验脚本

用法:
    python check_prc.py <file.prc>           # 检查单个文件
    python check_prc.py <directory>          # 检查目录下所有 .prc 文件

检查项:
    1. 包含 GO_ERROR EXCEPTION 声明
    2. 包含 WHEN GO_ERROR THEN 异常处理
    3. 包含 WHEN OTHERS THEN 异常处理
    4. 成功路径赋值 O_RETURN_CODE := 0
    5. 成功路径赋值 O_RETURN_MSG := '执行成功'
    6. 包含 ROLLBACK (至少2处)
    7. 文件末尾有 / 结束符
    8. 包含 Wolf 文件头 (--copyright wolf 1.0)
    9. 包含 func_remark 字段
    10. _A 操作包含 SYS_GUID()
    11. _A 操作包含 CREATE_USER 审计字段
    12. _U 操作包含 UPDATE_TIME := SYSDATE
    13. _Q 操作包含 WOLF.TYPES.CURSORTYPE
    14. _Q 操作包含 ROWNUM 分页
    15. 百分率字段 _A/_U 中 / 100, _Q 中 * 100 (提示性检查)
"""

import sys
import os
import re
from pathlib import Path


def check_prc_file(filepath: str) -> list:
    """检查单个 .prc 文件，返回问题列表"""
    issues = []
    warnings = []

    with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()

    filename = os.path.basename(filepath).lower()

    # 提取操作后缀
    suffix = None
    for s in ['_a', '_u', '_d', '_q', '_before', '_after']:
        if filename.endswith(s + '.prc'):
            suffix = s
            break
    is_ps = filename.startswith('ps_')

    # 1. GO_ERROR 声明
    if 'GO_ERROR EXCEPTION' not in content.upper():
        issues.append("[必检] 缺少 GO_ERROR EXCEPTION 声明")

    # 2. WHEN GO_ERROR
    if 'WHEN GO_ERROR' not in content.upper():
        issues.append("[必检] 缺少 WHEN GO_ERROR THEN 异常处理")

    # 3. WHEN OTHERS
    if 'WHEN OTHERS' not in content.upper():
        issues.append("[必检] 缺少 WHEN OTHERS THEN 异常处理")

    # 4. O_RETURN_CODE := 0
    if 'O_RETURN_CODE := 0' not in content and "O_RETURN_CODE :=0" not in content:
        issues.append("[必检] 缺少 O_RETURN_CODE := 0 (成功返回)")

    # 5. O_RETURN_MSG := '执行成功'
    if '执行成功' not in content:
        issues.append("[必检] 缺少 O_RETURN_MSG := '执行成功'")

    # 6. ROLLBACK 至少2处
    rollback_count = content.upper().count('ROLLBACK')
    if rollback_count < 2:
        issues.append(f"[必检] ROLLBACK 仅出现 {rollback_count} 次，应至少2处(GO_ERROR + OTHERS)")

    # 7. 文件末尾 / 结束符
    stripped = content.rstrip()
    if not stripped.endswith('/'):
        issues.append("[必检] 文件末尾缺少 / 编译结束符")

    # 8. Wolf 文件头
    if 'copyright wolf' not in content.lower():
        issues.append("[必检] 缺少 Wolf 文件头 (--copyright wolf 1.0)")

    # 9. func_remark
    if 'func_remark' not in content.lower():
        warnings.append("[警告] 缺少 func_remark 字段")

    # 10. _A 包含 SYS_GUID()
    if suffix == '_a':
        if 'SYS_GUID()' not in content.upper():
            issues.append("[必检] _A 操作缺少 SYS_GUID() 主键赋值")
        # 11. _A 包含 CREATE_USER
        if 'CREATE_USER' not in content.upper():
            warnings.append("[警告] _A 操作缺少 CREATE_USER 审计字段")

    # 12. _U 包含 UPDATE_TIME := SYSDATE
    if suffix == '_u':
        if 'UPDATE_TIME' not in content.upper():
            warnings.append("[警告] _U 操作缺少 UPDATE_TIME 刷新")
        if 'SYSDATE' not in content.upper():
            warnings.append("[警告] _U 操作缺少 SYSDATE")

    # 13. _Q 包含 CURSORTYPE
    if suffix == '_q':
        if 'CURSORTYPE' not in content.upper():
            issues.append("[必检] _Q 查询缺少 WOLF.TYPES.CURSORTYPE")
        # 14. _Q 包含 ROWNUM
        if 'ROWNUM' not in content.upper():
            warnings.append("[警告] _Q 查询未使用 ROWNUM 分页")

    # 15. OFFSET/FETCH 检查 (禁止)
    if 'OFFSET' in content.upper() and 'FETCH' in content.upper():
        issues.append("[必检] 禁止使用 OFFSET/FETCH 分页，应使用 ROWNUM")

    return issues, warnings


def main():
    if len(sys.argv) < 2:
        print("用法: python check_prc.py <file.prc|directory>")
        sys.exit(1)

    target = sys.argv[1]

    if os.path.isfile(target):
        files = [target]
    elif os.path.isdir(target):
        files = [str(p) for p in Path(target).rglob('*.prc')]
    else:
        print(f"错误: {target} 不存在")
        sys.exit(1)

    total_issues = 0
    total_warnings = 0
    total_files = 0

    for filepath in sorted(files):
        if filepath.endswith('模板_') and '.prc' in filepath:
            continue  # 跳过模板文件

        total_files += 1
        issues, warnings = check_prc_file(filepath)

        rel_path = os.path.relpath(filepath)

        if issues or warnings:
            print(f"\n📄 {rel_path}")
            for issue in issues:
                print(f"  ❌ {issue}")
                total_issues += 1
            for warning in warnings:
                print(f"  ⚠️  {warning}")
                total_warnings += 1
        else:
            print(f"✅ {rel_path}")

    print(f"\n{'='*60}")
    print(f"检查完成: {total_files} 个文件, {total_issues} 个问题, {total_warnings} 个警告")

    if total_issues > 0:
        sys.exit(1)


if __name__ == '__main__':
    main()
