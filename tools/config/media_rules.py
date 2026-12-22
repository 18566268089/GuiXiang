"""图集、行囊图标和合成器的运行时约束。通用导表已检查主键、外键和枚举。"""
from collections import defaultdict
from pathlib import Path
import re


# Canvas 直接绘制时依赖的图集和最少帧数。地图摆件的动态帧由 map_rules 校验。
CANVAS = dict(materials=0, stones=0, fields=0, rooms=0, activities=0, castHome=0, castTown=0,
              goods1=0, goods2=0, cookTomato=0, cookPantry=0, cookPlates1=0, cookPlates2=0, cookTools=0, cookCuts=0,
              leaseKeeper=0, hallDining=9, hallKitchen=12, hallExtra=12, hallGuests=16, hallViews=20,
              trees=6, banks=6, details=8, districtProps=3, furniture=12, crops=8, kitchen=6, meals=9)
UI = {'cover', 'logo', 'props', 'satchel', 'goods3', 'goods4', 'castFaces',
      'faces', 'benchTop', 'cookVertical', 'orderPantry', 'orderBoard', 'orderStove'}


def webp_size(path):
    """只读 WebP 头，按标准图集像素校验。手机包在构建时同比缩放。"""
    with path.open('rb') as image:
        header = image.read(30)
    if len(header) == 30 and header[:4] == b'RIFF' and header[8:12] == b'WEBP':
        kind = header[12:16]
        if kind == b'VP8X':
            return tuple(1 + int.from_bytes(header[i:i+3], 'little') for i in (24, 27))
        if kind == b'VP8 ' and header[23:26] == b'\x9d\x01\x2a':
            return tuple(int.from_bytes(header[i:i+2], 'little') & 0x3fff for i in (26, 28))
        if kind == b'VP8L' and header[20] == 0x2f:
            size = int.from_bytes(header[21:25], 'little')
            return 1 + (size & 0x3fff), 1 + ((size >> 14) & 0x3fff)
    raise ValueError('无法识别 WebP 图集')


def validate_art(db, schema, error):
    def fail(table, rid, field, message):
        error(table, rid, field, 'E_ART', message)

    folder = Path(__file__).resolve().parents[2]/'assets'/'atlas'
    files = {p.stem: p for p in folder.glob('*.webp')}
    atlases = {r['key']: r for r in db['atlas'].values()}
    missing = (CANVAS.keys() | UI) - atlases.keys()
    if missing:
        fail('atlas', None, 'key', '缺少画面使用的图集 '+', '.join(sorted(missing)))
    sizes = {}
    for rid, row in db['atlas'].items():
        key = row['key']
        if not re.fullmatch('[a-z][a-zA-Z0-9]*', key) or key not in files:
            fail('atlas', rid, 'key', '须使用 assets/atlas 中大小写一致的 WebP 文件名，不含扩展名')
        else:
            try:
                sizes[rid] = webp_size(files[key])
            except (OSError, ValueError):
                fail('atlas', rid, 'key', '无法读取 WebP 图集尺寸')
        if key in CANVAS and not row['preload']:
            fail('atlas', rid, 'preload', '画布直接使用的图集须预加载')
        if row['count'] < CANVAS.get(key, 0):
            fail('atlas', rid, 'count', f'裁剪帧数不能小于 {CANVAS.get(key, 0)}')

    frames = defaultdict(set)
    for rid, row in db['sprite'].items():
        aid = row['atlasId']
        frames[aid].add(row['frame'])
        if not 0 <= row['frame'] < db['atlas'][aid]['count']:
            fail('sprite', rid, 'frame', '帧号从 0 开始，须小于图集声明的帧数')
        for axis, size, index in [('x', 'width', 0), ('y', 'height', 1)]:
            if row[axis] < 0:
                fail('sprite', rid, axis, '裁剪起点不能为负')
            if row[size] <= 0:
                fail('sprite', rid, size, '裁剪尺寸须为正数')
            elif aid in sizes and row[axis] + row[size] > sizes[aid][index]:
                fail('sprite', rid, axis, '裁剪区域超出图集尺寸 %d × %d' % sizes[aid])
    for rid, row in db['atlas'].items():
        if len(frames[rid]) != row['count']:
            fail('atlas', rid, 'count', f"实际登记了 {len(frames[rid])} 个裁剪帧，请核对帧数和序号")
    for rid, row in db['recipe'].items():
        if not 0 <= row['tile'] < atlases.get('meals', {}).get('count', 0):
            fail('recipe', rid, 'tile', '成菜帧号超出 meals 图集范围')

    icons = {r['key'] for r in db['iconTile'].values()}
    missing = {'seed', 'bike', '青布钱袋', '明信片', '鸡蛋'} - icons
    if missing:
        fail('iconTile', None, 'key', '缺少界面使用的物品图标 '+', '.join(sorted(missing)))
    for rid, row in db['iconTile'].items():
        if not 0 <= row['tile'] < 4 * 20:
            fail('iconTile', rid, 'tile', '行囊图标使用 goods1 至 goods4，每张 20 格，编号为 0 至 79')
    bindings = {r['key'] for r in db['iconBinding'].values()}
    for key in set(schema['enums']['bagIcon']) - bindings:
        fail('iconBinding', None, 'key', '缺少物品图标关联 '+key)
    for rid, row in db['belonging'].items():
        # 这五件随身物件由 pack.mjs 单独绘制 SVG。
        if row['key'] not in {'rubber', 'bill', 'receipt', 'boat', 'vine'} and row['art'] not in icons:
            fail('belonging', rid, 'art', '随身物件应填写行囊图标键')


def validate_audio(db, error):
    def fail(table, rid, field, message):
        error(table, rid, field, 'E_AUDIO', message)

    def pitch(table, rid, field, n):
        # 与 sound.mjs 的 D3 五声音阶对应，保留基频在 20 至 20000 Hz 间的音级。
        if not -14 <= n <= 35:
            fail(table, rid, field, '音级应在 -14 至 35 之间')

    missing = {'标题', *(r['key'] for r in db['season'].values())} - {r['key'] for r in db['melody'].values()}
    if missing:
        fail('melody', None, 'key', '缺少配乐 '+', '.join(sorted(missing)))
    chords = {r['bass'] for r in db['chord'].values()}
    for rid, row in db['chord'].items():
        for field in ('first', 'second', 'third', 'fourth'):
            pitch('chord', rid, field, row[field])
    bars = defaultdict(list)
    for rid, row in db['bar'].items():
        bars[row['melodyId']].append(row['position'])
        if row['bass'] not in chords:
            fail('bar', rid, 'bass', '低音在和声表中没有对应和弦')
    lead = {db['bar'][r['barId']]['melodyId'] for r in db['note'].values()}
    for rid, row in db['melody'].items():
        # 每格 30/BPM 秒。夜间再减 6 BPM，笛子起音至少需要 85 毫秒。
        if row['bpm'] <= 6 or 30 * .97 / row['bpm'] <= .085:
            fail('melody', rid, 'bpm', '夜间减速后须为正，单格须足够起音，速度应在 7 至 342 之间')
        count = len(bars[rid])
        if not 1 <= count <= 16 or sorted(bars[rid]) != list(range(count)):
            fail('melody', rid, 'id', '配乐需有 1 至 16 个小节，位置从 0 连续编号')
        if rid not in lead:
            fail('melody', rid, 'id', '允许休止小节，但整首配乐缺少旋律')
    for rid, row in db['note'].items():
        pitch('note', rid, 'tone', row['tone'])
        if not 0 <= row['step'] < 8:
            fail('note', rid, 'step', '小节内的起音位置为 0 至 7')
        if not 1 <= row['duration'] <= 8 - row['step']:
            fail('note', rid, 'duration', '音长须为正，且不能跨过本小节的第 8 格')
    groups = {r['group'] for r in db['rhythm'].values()}
    # 两段各八小节，后半段拨弦偏移一组。组号 8 不会被调度。
    if not 1 <= len(groups) <= 8 or groups != set(range(len(groups))):
        fail('rhythm', None, 'group', '拨弦需有 1 至 8 组，从 0 连续编号')
    for rid, row in db['rhythm'].items():
        if not 0 <= row['step'] < 8:
            fail('rhythm', rid, 'step', '拨弦位置为 0 至 7')
        if not 0 <= row['tone'] < 4:
            fail('rhythm', rid, 'tone', '和弦音位为 0 至 3')

    effects = {r['event'] for r in db['effect'].values()}
    required = set('tap story coin letter success heart sleep foot wood water hoe harvest'.split())
    if not required <= effects:
        fail('effect', None, 'event', '缺少动作音效 '+', '.join(sorted(required - effects)))
    # step 共用 foot 通道，string1 至 string5 由合成器即时生成，不读取音效行。
    builtin = {'step', *(f'string{i}' for i in range(1, 6))}
    # 道具热区独立使用登记事件，见 task_rules.validate。
    for table, field in [('townVisit', 'sound'), ('repairStep', 'sound')]:
        for rid, row in db[table].items():
            if row[field] not in effects | builtin:
                fail(table, rid, field, '互动音效未登记')
    fields = {'pluck': {'note'}, 'slide': {'hz1', 'hz2', 'duration'}, 'rustle': {'hz1', 'duration', 'attack'}}
    for rid, row in db['effect'].items():
        kind, event = row['type'], row['event']
        if event in builtin or event != event.strip():
            fail('effect', rid, 'event', '事件键不能含首尾空格或使用合成器保留键')
        if not 0 < row['volume'] <= 1:
            fail('effect', rid, 'volume', '单层增益须大于 0 且不超过 1')
        if row['delay'] < 0:
            fail('effect', rid, 'delay', '起音延迟不能为负')
        for field in ('note', 'hz1', 'hz2', 'duration', 'attack'):
            value = row[field]
            if field not in fields[kind]:
                if value is not None:
                    fail('effect', rid, field, f'{kind} 不使用此字段，请留空')
            elif value is None:
                fail('effect', rid, field, f'{kind} 需要此字段')
            elif field == 'note':
                pitch('effect', rid, field, value)
            elif field in ('hz1', 'hz2') and not 0 < value <= 20000:
                fail('effect', rid, field, '频率须大于 0 且不超过 20000 Hz')
        length = row['duration']
        if kind == 'slide' and length is not None and length <= .009:
            fail('effect', rid, 'duration', '滑音时长须大于起音的 0.009 秒')
        if kind == 'rustle' and length is not None:
            # 三秒底噪从随机位置（首秒内）取样。
            if not 0 < length <= 2:
                fail('effect', rid, 'duration', '气声时长须为正且不超过 2 秒')
            if row['attack'] is not None and not 0 <= row['attack'] < length:
                fail('effect', rid, 'attack', '气声起音须非负且短于总时长')


def validate(db, schema, error):
    validate_art(db, schema, error)
    validate_audio(db, error)
