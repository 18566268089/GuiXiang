"""读取真实工作簿，所有负例只改内存中的单元格。"""
from contextlib import redirect_stdout
from decimal import Decimal as D
from io import StringIO
import json
from pathlib import Path
from shutil import copytree, ignore_patterns
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from xml.etree.ElementTree import fromstring

import export
import xlsx


class ExportTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        root = Path(__file__).resolve().parents[2]/'config'
        for folder in ('excel', 'schema'):
            copytree(root/folder, self.base/folder, ignore=ignore_patterns('~$*'))
        self.output = self.base/'generated'

    def run_export(self, *flags, edit=None):
        def source(*args):
            for title, rows in xlsx.read_book(*args):
                if edit:
                    edit(title, rows)
                yield title, rows

        argv = ['export.py', '--config', str(self.base), *flags]
        with patch.object(sys, 'argv', argv), patch.object(export, 'read_book', source), redirect_stdout(StringIO()):
            export.main()

    def snapshot(self):
        return {p.name: p.read_bytes() for p in self.output.iterdir()}

    def test_bad_cells_leave_previous_batch(self):
        self.run_export()
        previous = self.snapshot()
        # 负例固定使用样表的列顺序和 ID 排序，不依赖策划本地的物理排序。
        specs = json.loads((self.base/'schema/tables.json').read_text(encoding='utf-8-sig'))['tables']
        fields = {s['sheet']: list(s['fields']) for s in specs.values()}

        def arrange(sheet, rows):
            order = sorted(rows, key=lambda n: (0, n) if n < 4 else (1, rows[n].get(1, 0)))
            indices = {i: fields[sheet].index(f)+1 for i, f in rows[2].items()}
            sorted_rows = [{indices[k]: v for k,v in rows[n].items()} for n in order if n < 4 or 1 in rows[n]]
            rows.clear()
            rows.update(enumerate(sorted_rows, 1))

        for title, row, col, new, code in [
            ('作物', 5, 1, D(1001), 'E_ID'),
            ('作物', 4, 2, D(9999), 'E_REF_MISSING'),
            ('作物', 4, 2, D(2201), 'E_KIND'),
            ('对白节点', 4, 5, D(5001), 'E_CYCLE'),
            ('节点动作', 4, 4, 'unknown', 'E_TYPE'),
            ('奖励明细', 5, 3, D(2101), 'E_UNIQUE'),
            ('奖励明细', 4, 4, '3', 'E_TYPE'),
            ('奖励组', 4, 3, D(1), 'E_TYPE'),
            ('奖励明细', 4, 4, D(0), 'E_RANGE'),
            ('物品基础', 4, 4, D('3.1'), 'E_TYPE'),
            ('物品基础', 4, 4, D(-1), 'E_PRICE'),
            ('物品基础', 4, 2, '__proto__', 'E_NAME'),
            ('物品基础', 4, 2, '茄子"酱', 'E_NAME'),
            ('物品基础', 4, 2, '车票', 'E_NAME'),
            ('田垄规则', 4, 2, D(99), 'E_MAP'),
            ('作物', 3, 2, 'int', 'E_HEADER'),
            ('作物', 2, 2, 'note', 'E_HEADER')
        ]:
            def change(sheet, rows):
                if sheet == title:
                    arrange(sheet, rows)
                    rows[row][col] = new

            with self.subTest(title=title, row=row, col=col, error=code):
                with self.assertRaisesRegex(ValueError, f'{code} .*{title}  {xlsx.column(col)}{row}'):
                    self.run_export(edit=change)
                self.assertEqual(previous, self.snapshot())

        def orphan(sheet, rows):
            if sheet == '对白节点':
                arrange(sheet, rows)
                rows[4][5] = D(5003)

        with self.assertRaisesRegex(ValueError, 'E_UNREACHABLE'):
            self.run_export(edit=orphan)
        self.assertEqual(previous, self.snapshot())

    def test_new_content_guards(self):
        self.run_export()
        previous = self.snapshot()
        for title, rid, field, value, code in [
            ('日常消耗', 1, 'perWork', D(0), 'E_DIET'),
            ('借种规则', 1, 'loanCount', D(0), 'E_SEED'),
            ('借种规则', 1, 'lowStock', D(-1), 'E_SEED'),
            ('种子摊', 2, 'price', D(-3), 'E_SEED'),
            ('营业文案', 1, 'text', '花了 {总额} 元。', 'E_PARAM'),
            ('日常消耗', 1, 'foragePointId', D(7113), 'E_DIET'),
            ('饱食状态', 5, 'min', D(42), 'E_DIET'),
            ('饱食状态', 1, 'recovery', D(101), 'E_DIET'),
            ('食物效果', 4, 'recipeId', D(2), 'E_DIET'),
            ('食物效果', 5, 'price', D(-1), 'E_DIET'),
            ('饮食文案', 1, 'text', '{未知}', 'E_PARAM'),
            ('开局与生活', 1, 'fairDay', D(0), 'E_RANGE'),
            ('开局与生活', 1, 'replyId', D(3001), 'E_REPLY'),
            ('时钟与移动', 1, 'dinner', D(100), 'E_CLOCK'),
            ('季节', 1, 'weather', '晴雷', 'E_WEATHER'),
            ('操作反馈', 1, 'text', '{不存在的参数}', 'E_PARAM'),
            ('操作反馈', 1, 'text', '<b>内容</b>', 'E_TEXT'),
            ('后山材料', 1, 'stepId', D(2), 'E_GATHER'),
            ('用料', 2, 'amount', D(0), 'E_INGREDIENT'),
            ('用料', 2, 'itemId', D(2001), 'E_INGREDIENT'),
            ('用料', 3, 'itemId', D(2002), 'E_RECIPE'),
            ('火候参数', 2, 'bladeMax', D('0.01'), 'E_COOK'),
            ('本机相册', 1, 'zoomStep', D(0), 'E_PHOTO'),
            ('写生颜料', 1, 'color', '#333;display:none', 'E_PHOTO'),
            ('按钮尺寸', 2, 'bike', D(-1), 'E_CONTROL'),
            ('默认操作', 1, 'music', D('1.2'), 'E_CONTROL'),
            ('工具栏', 1, 'shortcut', 'W', 'E_CONTROL')
        ]:
            def change(sheet, rows):
                if sheet == title:
                    col = next(c for c, f in rows[2].items() if f == field)
                    next(r for n, r in rows.items() if n >= 4 and r.get(1) == rid)[col] = value
            with self.subTest(sheet=title, rid=rid, field=field):
                with self.assertRaisesRegex(ValueError, code):
                    self.run_export(edit=change)
                self.assertEqual(previous, self.snapshot())

    def test_career_guards(self):
        self.run_export()
        previous = self.snapshot()
        for title, rid, field, value, code in [
            ('入门规则', 1, 'giftCount', D(0), 'E_CAREER'),
            ('入门规则', 1, 'inviteCount', D(5), 'E_CAREER'),
            ('入门规则', 1, 'repairFee', D(-1), 'E_CAREER'),
            ('入门规则', 1, 'seedDay', D(2), 'E_CAREER'),
            ('入门规则', 1, 'gripPercent', D(100), 'E_CAREER'),
            ('调试起点', 1, 'key', 'unknown', 'E_CAREER'),
            ('调试起点', 1, 'detail', '待完成{count}', 'E_PARAM'),
            ('传授菜谱', 1, 'key', 'berry', 'E_CAREER'),
            ('传授菜谱', 1, 'label', '萝卜汤', 'E_NAME'),
            ('传授菜谱', 1, 'cropId', D(999999), 'E_REF_MISSING'),
            ('传授菜谱', 2, 'amount', D(0), 'E_RECIPE'),
            ('传授菜谱', 2, 'method', 'simmer', 'E_RECIPE'),
            ('传授菜谱', 2, 'tile', D(99), 'E_ART'),
            ('传授菜谱', 3, 'fullness', D(101), 'E_RECIPE'),
            ('传授菜谱', 3, 'mood', D(-1), 'E_RECIPE'),
            ('街坊对白', 160001, 'id', D(130001), 'E_ID'),
            ('街坊对白', 160001, 'scene', 'teacher', 'E_CAREER'),
            ('街坊对白', 160001, 'step', D(99), 'E_ORDER'),
            ('街坊对白', 160001, 'actorId', D(9003), 'E_ACTOR'),
            ('街坊对白', 160001, 'yes', '提前回答', 'E_CHOICE'),
            ('街坊对白', 160407, 'no', None, 'E_CHOICE'),
            ('街坊对白', 160405, 'text', '分我 {fee} 元。', 'E_PARAM'),
            ('街坊对白', 160701, 'text', '修壶要花钱。', 'E_PARAM'),
            ('手艺文案', 16, 'text', '新菜 {count}', 'E_PARAM'),
            ('手艺文案', 1, 'text', '<b>手艺簿</b>', 'E_TEXT'),
            ('手艺文案', 1, 'text', '&#x3c;手艺簿', 'E_TEXT'),
            ('图纸', 1, 'lesson', False, 'E_CRAFT'),
            ('图纸', 1, 'fee', D(1), 'E_CRAFT'),
            ('图纸', 2, 'cost', D(-1), 'E_CRAFT'),
            ('图纸', 3, 'pay', D(1), 'E_CRAFT'),
            ('营业规则', 1, 'servings', D(0), 'E_SHOP'),
            ('营业规则', 1, 'minutes', D(1440), 'E_CLOCK'),
            ('营业规则', 1, 'regularBonus', D(-1), 'E_SHOP'),
            ('营业规则', 1, 'serviceFee', D(1), 'E_SHOP'),
            ('来客', 1, 'dishKey', 'egg', 'E_REF_MISSING'),
            ('来客', 1, 'actorId', D(9001), 'E_ACTOR'),
            ('来客', 1, 'wish', '捎一份{label}。', 'E_PARAM'),
            ('店内家什', 1, 'price', D(0), 'E_PRICE'),
            ('店内家什', 2, 'key', 'unknown', 'E_CAREER'),
            ('食材', 1, 'cost', D(0), 'E_PRICE'),
            ('食材', 1, 'kind', 'spice', 'E_KIND'),
            ('自由菜谱', 1, 'main2', 'missing', 'E_REF_MISSING'),
            ('自由菜谱', 1, 'main2', 'egg', 'E_RECIPE'),
            ('自由菜谱', 1, 'board', 'rice', 'E_RECIPE'),
            ('自由菜谱', 2, 'cutFood', None, 'E_RECIPE'),
            ('自由菜谱', 2, 'cutFood', 'carrot', 'E_RECIPE'),
            ('自由菜谱', 2, 'method', 'steam', 'E_RECIPE'),
            ('街坊点单', 1, 'dish', 'missing', 'E_REF_MISSING'),
            ('街坊点单', 1, 'want1', 'missing', 'E_REF_MISSING'),
            ('街坊点单', 1, 'want2', 'veg', 'E_ORDER'),
            ('街坊点单', 1, 'want2', 'sugar', 'E_ORDER'),
            ('街坊点单', 2, 'want1', 'rice', 'E_ORDER'),
            ('街坊点单', 1, 'face', D(10), 'E_ART')
        ]:
            def change(sheet, rows):
                if sheet == title:
                    col = next(c for c, f in rows[2].items() if f == field)
                    next(r for n, r in rows.items() if n >= 4 and r.get(1) == rid)[col] = value
            with self.subTest(sheet=title, rid=rid, field=field):
                with self.assertRaisesRegex(ValueError, f'{code} .*{title}  '):
                    self.run_export(edit=change)
                self.assertEqual(previous, self.snapshot())

    def test_career_required_tables(self):
        self.run_export()
        previous = self.snapshot()
        required = ('入门规则', '调试起点', '街坊对白', '传授菜谱', '手艺文案', '图纸', '营业规则', '来客',
                    '食材', '自由菜谱', '街坊点单')

        def drop_records(title, rows):
            if title in required:
                for n in list(rows):
                    if n >= 4:
                        del rows[n]

        with self.assertRaises(ValueError) as caught:
            self.run_export(edit=drop_records)
        for title in required:
            self.assertRegex(str(caught.exception), f'E_REQUIRED .*{title}  ')
        self.assertEqual(previous, self.snapshot())

    def test_reordered_columns_and_rows(self):
        def reorder(sheet, rows):
            if sheet == '作物':
                note = next(i for i, field in rows[2].items() if field == 'note')
                for row in rows.values():
                    if 2 in row or 3 in row:
                        row[2], row[3] = row.get(3), row.get(2)
                rows[4], rows[5] = rows[5], rows[4]
                rows[max(rows)+1][{2: 3, 3: 2}.get(note, note)] = '只有备注'
        self.run_export()
        self.run_export('--check', edit=reorder)

    def test_save_identity_guard(self):
        self.run_export()
        previous = self.snapshot()
        schema = json.loads((self.base/'schema/tables.json').read_text(encoding='utf-8-sig'))
        specs = {s['sheet']: (k, s['fields']) for k, s in schema['tables'].items()}

        for key, old in [('crop', 1002), ('item', 2201), ('item', 2001), ('item', 2103),
                         ('node', 5004), ('node', 5007), ('reward', 3001)]:
            def renumber(sheet, rows):
                # 同时更新全部引用，确保仅靠一般外键检查不能发现错误。
                table, fields = specs[sheet]
                for c, f in rows[2].items():
                    if (table == key and f == 'id') or fields[f].rstrip('?') == f'ref<{key}>':
                        for n, row in rows.items():
                            if n >= 4 and row.get(c) == old:
                                row[c] = D(999999)

            with self.subTest(key=key, old=old):
                with self.assertRaisesRegex(ValueError, f'E_MIGRATION .*{key}/{old}.*存档迁移') as caught:
                    self.run_export(edit=renumber)
                self.assertNotIn('E_REF_MISSING', str(caught.exception))
                self.assertEqual(previous, self.snapshot())

        def change_grant(sheet, rows):
            if sheet == '奖励组':
                col = next(c for c, f in rows[2].items() if f == 'once')
                next(row for row in rows.values() if row.get(1) == 3001)[col] = False

        with self.assertRaisesRegex(ValueError, 'E_MIGRATION .*3001 .*once'):
            self.run_export(edit=change_grant)
        def remove_grant(sheet, rows):
            if sheet == '对白节点':
                col = next(c for c, f in rows[2].items() if f == 'rewardId')
                for row in rows.values():
                    if row.get(col) == 3001:
                        del row[col]

        with self.assertRaisesRegex(ValueError, 'E_MIGRATION .*4001 .*3001'):
            self.run_export(edit=remove_grant)
        self.assertEqual(previous, self.snapshot())

    def test_insert_line_and_move_grant(self):
        def insert(sheet, rows):
            columns = {name: col for col, name in rows[2].items()}
            if sheet == '对白节点':
                original = next(row for row in rows.values() if row.get(columns['rewardId']) == 3001)
                following = original.copy()
                following[1] = D(999999)
                following[columns['text']] = '新插入的台词'
                original.pop(columns['rewardId'])
                original[columns['nextId']] = following[1]
                rows[max(rows)+1] = following
            elif sheet == '奖励明细':
                next(row for row in rows.values() if row.get(1) == 3101)[columns['amount']] += 1

        self.run_export(edit=insert)
        self.run_export('--check', edit=insert)
        data = self.snapshot()
        self.assertEqual(json.loads(data['node.json'])[-1]['rewardId'], 3001)

    def test_publication(self):
        def change(sheet, rows):
            if sheet == '物品基础':
                price = next(i for i, field in rows[2].items() if field == 'sellPrice')
                next(r for n, r in rows.items() if n >= 4 and price in r)[price] += 1

        with self.assertRaisesRegex(ValueError, 'E_STALE'):
            self.run_export('--check')
        self.assertFalse(self.output.exists())
        self.run_export()
        previous = self.snapshot()
        with self.assertRaisesRegex(ValueError, 'E_STALE'):
            self.run_export('--check', edit=change)
        self.assertEqual(previous, self.snapshot())

        original = Path.rename

        def interrupt(path, dest):
            if dest == self.output and path.name.startswith('.export-'):
                raise PermissionError('模拟目录被占用')
            return original(path, dest)

        with patch.object(Path, 'rename', interrupt), self.assertRaises(PermissionError):
            self.run_export(edit=change)
        self.assertEqual(previous, self.snapshot())
        self.run_export(edit=change)
        self.assertNotEqual(previous['manifest.json'], self.snapshot()['manifest.json'])
        self.run_export('--check', edit=change)

    def test_wrong_workbook_and_tempfile(self):
        (self.base/'excel'/'~$种植配置.xlsx').touch()
        self.run_export()
        schema = self.base/'schema/tables.json'
        config = json.loads(schema.read_text(encoding='utf-8-sig'))
        config['tables']['reward']['workbook'] = '物品配置.xlsx'
        schema.write_text(json.dumps(config), encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'E_SOURCE .*奖励组'):
            self.run_export()

    def test_excel_types(self):
        def cell(xml):
            return xlsx.value(fromstring(f'<c xmlns="{xlsx.NS[1:-1]}" {xml}</c>'), ['词条'], {3})
        self.assertEqual(cell('t="s"><v>0</v>'), '词条')
        self.assertEqual(cell('t="inlineStr"><is><r><t>一</t></r><r><t>二</t></r></is>'), '一二')
        for expr in ('t="n"><f>2+2</f><v>4</v>', 't="e"><v>#REF!</v>', 's="3"><v>45560</v>'):
            with self.assertRaises(ValueError):
                cell(expr)


if __name__ == '__main__':
    unittest.main()
