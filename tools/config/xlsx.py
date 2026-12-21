"""最小只读 OOXML 适配器。按关系 ID 定位页签，保留 Excel 的原始类型和行列。"""
from collections import defaultdict
from decimal import Decimal, InvalidOperation
import posixpath
import re
from xml.etree import ElementTree as ET
from zipfile import ZipFile

NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
REL = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'


def column(n):
    name = ''
    while n:
        n, digit = divmod(n-1, 26)
        name = chr(65+digit) + name
    return name


def position(address):
    letters, number = re.fullmatch(r'([A-Z]{1,3})([1-9]\d*)', address).groups()
    col = 0
    for c in letters:
        col = col*26 + ord(c)-64
    return int(number), col


def rich_text(node):
    # 拼回富文本的各段，不将拼音标注当成正文。
    return ''.join(t.text or '' for t in node.findall(NS+'t') + node.findall(NS+'r/'+NS+'t'))


def date_styles(z):
    if 'xl/styles.xml' not in z.namelist():
        return set()
    root = ET.fromstring(z.read('xl/styles.xml'))
    dates = set(range(14, 23)) | set(range(27, 37)) | set(range(45, 48)) | set(range(50, 59))
    for fmt in root.iter(NS+'numFmt'):
        code = re.sub(r'"[^"]*"|\\.|_.|\*.', '', fmt.get('formatCode', ''))
        if re.search(r'\[[hms]+\]', code, re.I) or re.search(r'[ymdhs]', re.sub(r'\[[^]]*\]', '', code), re.I):
            dates.add(int(fmt.get('numFmtId')))
    return {i for i, style in enumerate(root.findall(NS+'cellXfs/'+NS+'xf'))
            if int(style.get('numFmtId', '0')) in dates}


def value(cell, strings, dates):
    kind = cell.get('t', 'n')
    if cell.find(NS+'f') is not None:
        raise ValueError('禁止公式，请填入常量')
    if kind == 'inlineStr':
        return rich_text(cell.find(NS+'is'))
    raw = cell.findtext(NS+'v')
    if raw is None:
        return None
    if kind == 's' and raw.isdigit():
        return strings[int(raw)]
    if kind == 'str':
        return raw
    if kind == 'b' and raw in ('1', '0', 'true', 'false'):
        return raw in ('1', 'true')
    if kind == 'd' or int(cell.get('s', '0')) in dates:
        raise ValueError('禁止日期或时间序列')
    if kind == 'n':
        return Decimal(raw)
    raise ValueError('错误值或不支持的单元格类型 '+kind)


def read_book(path, expected, report):
    with ZipFile(path) as z:
        def xml(name):
            return ET.fromstring(z.read(name))

        targets = {r.get('Id'): posixpath.normpath(posixpath.join('xl', r.get('Target'))).lstrip('/')
                   for r in xml('xl/_rels/workbook.xml.rels') if r.get('TargetMode') != 'External'}
        strings = []
        if 'xl/sharedStrings.xml' in z.namelist():
            strings = [rich_text(item) for item in xml('xl/sharedStrings.xml').iter(NS+'si')]
        dates = date_styles(z)
        seen = set()
        for sheet in xml('xl/workbook.xml').iter(NS+'sheet'):
            title = sheet.get('name')
            if title.startswith('_'):
                continue
            if title not in expected or title in seen:
                report(title, 1, 1, 'E_SOURCE', '页签未登记或重复，请检查所属工作簿')
                continue
            seen.add(title)
            page = xml(targets[sheet.get(REL)])
            for tag in ('mergeCell', 'hyperlink'):
                for elem in page.iter(NS+tag):
                    row, col = position(elem.get('ref').split(':')[0])
                    report(title, row, col, 'E_CELL', '请解除合并或取消超链接')
            rows = defaultdict(dict)
            for c in page.findall(f'{NS}sheetData/{NS}row/{NS}c'):
                row, col = position(c.get('r'))
                try:
                    v = value(c, strings, dates)
                    if isinstance(v, str):
                        # Excel 在共享字符串中可能用 OOXML 转义保留 CR 等控制符。
                        v = re.sub(r'_x([0-9A-Fa-f]{4})_', lambda m: chr(int(m[1], 16)), v)
                        v = v.replace('\r\n','\n').replace('\r','\n')
                    if v is not None:
                        rows[row][col] = v
                except (ValueError, InvalidOperation) as exc:
                    report(title, row, col, 'E_CELL', str(exc))
            yield title, rows
        for missing in expected.keys()-seen:
            report(missing, 1, 1, 'E_SOURCE', '缺少已登记的页签')
