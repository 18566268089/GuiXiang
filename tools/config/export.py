"""从项目配置目录导出整批 JSON。--check 不改文件，--config 用于独立的测试目录。"""
import argparse
from collections import defaultdict
from decimal import Decimal
import hashlib
import json
import math
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
from xml.etree.ElementTree import ParseError
from zipfile import BadZipFile

sys.dont_write_bytecode = True
from xlsx import column, read_book
from rules import validate, validate_save_ids
import dialogue_rules
import map_rules
import task_rules
import content_rules
import career_rules
import media_rules


def parse(value, kind, enums):
    if value is None:
        if kind.endswith('?'):
            return None
        raise ValueError('必填字段为空')
    kind = kind.removesuffix('?')
    if kind == 'int' or kind.startswith('ref<'):
        if isinstance(value, Decimal) and value.is_finite() and value == value.to_integral_value():
            if -(2**31) <= value < 2**31 and (kind == 'int' or value > 0):
                return int(value)
    if kind == 'float' and isinstance(value, Decimal) and math.isfinite(value):
        return float(value)
    if kind == 'bool' and type(value) is bool:
        return value
    if isinstance(value, str) and value.strip():
        if kind in ('str', 'tstr'):
            return value
        if kind.startswith('enum<'):
            allowed = enums[kind[5:-1]]
            if value in allowed and value == value.strip():
                return value
            raise ValueError('可用值 '+', '.join(allowed))
    raise ValueError('需要 '+kind+' 类型的值')


def collect(schema, source, snapshot, feedback, meal_text, seed_text, career_text):
    books = defaultdict(dict)
    specs = schema['tables']
    db = {key: {} for key in specs}
    positions, columns, errors = {}, {}, []

    def issue(book, sheet, row, col, code, message):
        errors.append((book, sheet, row, col, code, message))

    for key, spec in specs.items():
        book, title = spec['workbook'], spec['sheet']
        if not re.fullmatch('[a-z][a-zA-Z0-9]*', key) or key == 'manifest':
            raise ValueError(f'E_SCHEMA  非法表键 {key}')
        if Path(book).name != book or not book.endswith('.xlsx') or book.startswith('~$'):
            raise ValueError(f'E_SCHEMA  非法工作簿名称 {book}')
        if title in books[book]:
            issue(book, title, 1, 1, 'E_SOURCE', '来源重复登记')
        books[book][title] = key

    for path in source.glob('*.xlsx'):
        if path.name not in books and not path.name.startswith('~$'):
            issue(path.name, '-', 1, 1, 'E_SOURCE', '工作簿未登记')
    for book, expected in books.items():
        def report(*args):
            issue(book, *args)

        try:
            for sheet, rows in read_book(source/book, expected, report):
                key = expected[sheet]
                fields = specs[key]['fields']
                cols = columns[key] = {}
                used = set(range(1, len(fields)+1))
                for cells in rows.values():
                    used.update(cells)
                for c in sorted(used):
                    field = rows[2].get(c)
                    if field in cols:
                        for index in (cols[field], c):
                            report(sheet, 2, index, 'E_HEADER', f'字段 {field} 重复')
                        continue
                    if (not isinstance(field, str) or not re.fullmatch('[a-z][A-Za-z0-9]*', field)
                            or field not in fields or (c == 1) != (field == 'id')):
                        report(sheet, 2, c, 'E_HEADER', f'缺列或非法字段 {field}，首列须为 id')
                        continue
                    cols[field] = c
                    if not isinstance(rows[1].get(c), str) or not rows[1][c].strip():
                        report(sheet, 1, c, 'E_HEADER', f'缺少 {field} 的中文列名')
                    if rows[3].get(c) != fields[field]:
                        report(sheet, 3, c, 'E_HEADER', f'{field} 列类型须为 {fields[field]}')
                if cols.keys() != fields.keys():
                    report(sheet, 2, 1, 'E_HEADER', '缺少字段 '+', '.join(sorted(fields.keys()-cols.keys())))
                    continue
                exported = {f: t for f, t in fields.items() if t != 'comment'}
                for n, cells in sorted(rows.items()):
                    if n < 4 or not any(cols[f] in cells for f in exported):
                        continue
                    record = {}
                    for field, kind in exported.items():
                        raw = cells.get(cols[field])
                        try:
                            record[field] = parse(raw, kind, schema['enums'])
                        except ValueError as exc:
                            report(sheet, n, cols[field], 'E_TYPE',
                                   f'记录 {cells.get(1)}  字段 {field}  值 {raw!r}  {exc}')
                    if len(record) != len(exported):
                        continue
                    rid = record['id']
                    if rid <= 0 or rid in db[key]:
                        report(sheet, n, 1, 'E_ID', f'记录 {rid}  主键必须为不重复的正整数')
                        continue
                    positions[key, rid] = n
                    db[key][rid] = record
        except (BadZipFile, ParseError, KeyError, OSError, ValueError, IndexError, AttributeError, TypeError) as exc:
            report('-', 1, 1, 'E_SOURCE', f'无法读取工作簿，请检查结构和文件权限 {exc}')

    def invalid(key, rid, field, code, message):
        spec = specs[key]
        if rid is not None:
            message = f'记录 {rid}  字段 {field}  值 {db[key][rid][field]}  {message}'
        issue(spec['workbook'], spec['sheet'], positions.get((key, rid), 4),
              columns.get(key, {}).get(field, 1), code, message)

    validate(db, schema, invalid)
    for version in snapshot:
        validate_save_ids(db, version, invalid)
    # 类型和外键错误会造成残缺记录。依赖完整数据的业务检查应在它们修正后再执行。
    if not errors:
        content_rules.validate(db, feedback, meal_text, seed_text, invalid)
        career_rules.validate(db, career_text, invalid)
        for rules in (dialogue_rules, map_rules, task_rules, media_rules):
            rules.validate(db, schema, invalid)
    if errors:
        raise ValueError('\n'.join(f'{code}  {book}  {sheet}  {column(c)}{r}  {msg}'
                                   for book, sheet, r, c, code, msg in sorted(errors)))
    return {k: [v[i] for i in sorted(v)] for k, v in db.items()}


def encode(value):
    return (json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False)+'\n').encode('utf-8')


def batch(schema, tables):
    files, index = {}, {}
    for name, rows in sorted(tables.items()):
        filename = name+'.json'
        data = files[filename] = encode(rows)
        index[name] = dict(file=filename, rowCount=len(rows), sha256=hashlib.sha256(data).hexdigest())
    version = schema['schemaVersion']
    content = hashlib.sha256(encode([version, index])).hexdigest()
    files['manifest.json'] = encode(dict(schemaVersion=version, contentVersion=content, tables=index))
    # 表键只允许字母数字。静态导入同一批 JSON，开发服、Node 测试和单文件包共用。
    imports = ["// 由 tools/config/export.py 生成，表结构见 config/schema/tables.json。"]
    for i, name in enumerate(index):
        imports.append(f"import table{i} from './{name}.json' with {{type:'json'}}")
    bindings = [f"  {name}:table{i}" for i, name in enumerate(index)]
    imports.append('export const sources={\n'+',\n'.join(bindings)+'\n}')
    imports.append(f"export const batchId='{content}'")
    files['sources.mjs'] = ('\n'.join(imports)+'\n').encode('utf-8')
    return files


def matches(target, files):
    if not target.is_dir() or {p.name for p in target.iterdir()} != files.keys():
        return False
    return all((target/name).is_file() and (target/name).read_bytes() == data for name, data in files.items())


def publish(target, files):
    # 先在同一卷写入并逐字节回读整批；Windows 下不能直接用非空目录覆盖非空目录。
    pending = target.with_name('.generated-previous')
    if pending.exists():
        raise ValueError('E_PUBLISH  上次发布未完成，请检查 '+str(pending))
    with TemporaryDirectory(prefix='.export-', dir=target.parent) as temp:
        stage = Path(temp)
        for name, data in files.items():
            (stage/name).write_bytes(data)
        if not matches(stage, files):
            raise ValueError('E_PUBLISH  回读校验失败')
        if target.exists():
            target.rename(pending)
        try:
            stage.rename(target)
        except OSError:
            if pending.exists():
                pending.rename(target)
            raise
        # 仅清理上次由本工具生成的文件，不对未知目录做递归删除。
        if pending.exists():
            for name in files:
                (pending/name).unlink(missing_ok=True)
            pending.rmdir()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config', type=Path, default=Path(__file__).resolve().parents[2]/'config')
    parser.add_argument('--check', action='store_true', help='只验表和比对现有产物')
    args = parser.parse_args()
    root = args.config.resolve()
    schema = json.loads((root/'schema/tables.json').read_text(encoding='utf-8-sig'))
    if type(schema.get('schemaVersion')) is not int or schema['schemaVersion'] <= 0:
        raise ValueError('E_SCHEMA  schemaVersion 必须是正整数')
    snapshot = [json.loads((root/'schema'/name).read_text(encoding='utf-8-sig'))
                for name in ('village-1.json','village-2.json')]
    feedback = json.loads((root/'schema/feedback.json').read_text(encoding='utf-8-sig'))
    meal_text = json.loads((root/'schema/meal-text.json').read_text(encoding='utf-8-sig'))
    seed_text = json.loads((root/'schema/seed-text.json').read_text(encoding='utf-8-sig'))
    career_text = json.loads((root/'schema/career-text.json').read_text(encoding='utf-8-sig'))
    tables = collect(schema, root/'excel', snapshot, feedback, meal_text, seed_text, career_text)
    files = batch(schema, tables)
    target = root/'generated'
    if not matches(target, files):
        if args.check:
            raise ValueError('E_STALE  配置未导出或与源表不符，请重新导表')
        if target.is_symlink() or (target.exists() and (not target.is_dir() or target.resolve() != target)):
            raise ValueError('E_PUBLISH  产物路径必须是普通目录')
        if any(p.name not in files or not p.is_file() for p in target.glob('*')):
            raise ValueError('E_PUBLISH  产物目录含未知文件，请手动检查')
        publish(target, files)
    print(f'{len(tables)} 张配置表，{sum(map(len, tables.values()))} 条记录，批次 '
          + json.loads(files['manifest.json'])['contentVersion'][:12])


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError) as exc:
        sys.exit(str(exc))
