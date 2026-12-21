"""回村篇的生活、行囊、烹饪和输入契约。只校验程序依赖的键、范围与关系。"""
from collections import defaultdict
import re

# 这些键对应现有的交互入口、存档字段或绘制方法。展示名、顺序和数值由表提供。
REQUIRED = {
    'season': '春 夏 秋 冬',
    'chapter': 'arrival gather cook lesson free harvest out chen light town seedLoan',
    'pocket': 'all food plants supply craft',
    'belonging': 'ticket rice egg wood vine boat bill receipt rubber',
    'cookStep': 'cut heat win miss',
    'cookRule': 'stir simmer',
    'buttonSize': 'normal',
    'mobileLabel': 'portrait landscape touch fixed',
    'hotkey': 'bag social business journal home sleep map leisure help',
    'repairStep': 'board tie'
}


def validate(db, parameters, meal_text, seed_text, error):
    for key, table in db.items():
        for rid, row in table.items():
            for field, value in row.items():
                if isinstance(value, str) and re.search(r"""[<>"'\x00]""", value):
                    error(key, rid, field, 'E_TEXT', '配置为纯文本，请使用中文引号，不能包含尖括号、半角引号或空字符')
    for name, keys in REQUIRED.items():
        actual = {row['key'] for row in db[name].values()}
        missing = set(keys.split()) - actual
        if missing:
            error(name, None, 'key', 'E_REQUIRED', '缺少程序使用的键 '+', '.join(sorted(missing)))
        if name in ('chapter', 'season', 'hotkey', 'repairStep') and actual - set(keys.split()):
            error(name, None, 'key', 'E_REQUIRED', '新增键需先提供对应的程序行为')
    for key in ('opening', 'clockRule', 'gmRule', 'controlPreset', 'repairRule', 'photoRule'):
        if set(db[key]) != {1}:
            error(key, None, 'id', 'E_REQUIRED', '应且仅应有一条 ID 为 1 的记录')
    if not db['pond']:
        error('pond', None, 'id', 'E_REQUIRED', '至少保留一条池塘见闻')

    for rid, row in db['photoRule'].items():
        if row['capacity'] < 1:
            error('photoRule', rid, 'capacity', 'E_PHOTO', '相册容量须为正数')
        if not 100 <= row['startZoom'] <= row['maxZoom'] or row['zoomStep'] <= 0 or any(
                (row[key]-100) % row['zoomStep'] for key in ('startZoom','maxZoom')):
            error('photoRule', rid, 'startZoom', 'E_PHOTO', '倍率从 100 开始，起始与最大倍率须对齐正数步长')
        if not 0 < row['quality'] <= 1:
            error('photoRule', rid, 'quality', 'E_PHOTO', '相片质量应大于 0 且不超过 1')
        if row['penSize'] <= 0 or row['pressure'] < 0:
            error('photoRule', rid, 'penSize', 'E_PHOTO', '笔宽须为正数，压感增量非负')
    if not db['ink']:
        error('ink', None, 'id', 'E_REQUIRED', '写生至少需要一种颜料')
    for rid, row in db['ink'].items():
        if not re.fullmatch('#[0-9a-fA-F]{6}', row['color']):
            error('ink', rid, 'color', 'E_PHOTO', '请使用带井号的六位十六进制色值')
    for rid, row in db['opening'].items():
        for field in ('cash', 'recovery'):
            if row[field] < 0:
                error('opening', rid, field, 'E_RANGE', '不得为负')
        for field in ('energy', 'maxMood', 'journalLimit', 'seasonDays'):
            if row[field] <= 0:
                error('opening', rid, field, 'E_RANGE', '须为正数')
        if not 0 <= row['mood'] <= row['maxMood']:
            error('opening', rid, 'mood', 'E_RANGE', '初始心情超出范围')
        if row['journalLimit'] < 360:
            error('opening', rid, 'journalLimit', 'E_MIGRATION', '旧档最多有 360 条日记，缩减前须迁移')
        if not 1 <= row['fairDay'] <= row['seasonDays']:
            error('opening', rid, 'fairDay', 'E_RANGE', '节日须在当季内')
        reward = db['reward'][row['replyId']]
        if reward['once'] or reward['mode'] != 'add':
            error('opening', rid, 'replyId', 'E_REPLY', '答谢可多次触发，须引用可重复追加的奖励组')
    for rid, row in db['season'].items():
        if not re.fullmatch('[晴阴雨雪]+', row['weather']):
            error('season', rid, 'weather', 'E_WEATHER', '使用晴、阴、雨、雪组成天气权重序列')
    for rid, row in db['clockRule'].items():
        times = ['dayStart', 'freeStart', 'dusk', 'dinner', 'dayEnd']
        previous = -1
        for field in times:
            if not previous < row[field] < 1440:
                error('clockRule', rid, field, 'E_CLOCK', '起床、自由行动、入夜、晚饭、结束须按当日分钟递增')
            previous = row[field]
        for field in ('dayRate', 'walk', 'run', 'ride'):
            if row[field] <= 0:
                error('clockRule', rid, field, 'E_CLOCK', '速度须为正数')
    for rid, row in db['gmRule'].items():
        for field, lower in (('cashMax', 0), ('bundle', 1), ('firstHarvestDay', 3)):
            if row[field] < lower:
                error('gmRule', rid, field, 'E_RANGE', f'不得小于 {lower}')

    def placeholders(name, row, field, allowed, required=False):
        text = row[field]
        tokens = re.findall(r'\{(\w+)\}', text)
        rest = re.sub(r'\{\w+\}', '', text)
        if set(tokens)-set(allowed) or '{' in rest or '}' in rest or (required and set(tokens) != set(allowed)):
            error(name, row['id'], field, 'E_PARAM', '请核对占位符，应使用 '+(' '.join('{'+t+'}' for t in allowed) or '纯文本'))

    for row in db['chapter'].values():
        placeholders('chapter', row, 'detail', ['收成日', '收成后1日', '收成后2日', '教学作物'])
    actual = set()
    for row in db['feedback'].values():
        key = row['key']
        actual.add(key)
        placeholders('feedback', row, 'text', parameters.get(key, []), True)
    missing = parameters.keys()-actual
    if missing:
        error('feedback', None, 'key', 'E_REQUIRED', '缺少操作反馈 '+', '.join(sorted(missing)))

    names = {r['name'] for r in db['item'].values()}
    for rid, row in db['belonging'].items():
        if row['name'] in names or row['name'] in ('egg', '__proto__', 'prototype', 'constructor'):
            error('belonging', rid, 'name', 'E_NAME', '随身物件与库存名称或系统键冲突')
        if db['pocket'][row['pocketId']]['key'] == 'all':
            error('belonging', rid, 'pocketId', 'E_POCKET', '随身是汇总页，请指定一个布袋')
    for rule in db['farmRule'].values():
        if rule['stakeItemId'] not in {r['itemId'] for r in db['itemHint'].values()}:
            error('itemHint', None, 'itemId', 'E_REQUIRED', '缺少搭架材料说明')
    for row in db['itemHint'].values():
        placeholders('itemHint', row, 'desc', ['名称', '消耗', '增产'])
    gather = db['gather']
    if {r['point'] for r in gather.values()} != {'wood0', 'wood1', 'wood2', 'vine'}:
        error('gather', None, 'point', 'E_GATHER', '须覆盖后山的三个木板点和藤条点')
    if {r['order'] for r in gather.values()} != {1, 2, 3, 4}:
        error('gather', None, 'order', 'E_GATHER', '修窗次序须为 1 至 4')
    for rid, row in gather.items():
        vine = row['point'] == 'vine'
        if db['belonging'][row['belongingId']]['key'] != ('vine' if vine else 'wood'):
            error('gather', rid, 'belongingId', 'E_GATHER', '材料与拾取点不符')
        if (row['order'] == 4) != vine or db['repairStep'][row['stepId']]['key'] != ('tie' if vine else 'board'):
            error('gather', rid, 'stepId', 'E_GATHER', '当前窗框需要先嵌三块板，再系藤条')
    validate_diet(db, meal_text, error, placeholders)
    validate_seeds(db, seed_text, error, placeholders)
    validate_cooking(db, error, placeholders)
    validate_controls(db, error)


def validate_cooking(db, error, placeholders):
    produce = {r['produceId'] for r in db['crop'].values()}
    ingredients = defaultdict(set)
    for rid, row in db['ingredient'].items():
        recipe = row['recipeId']
        intro = db['recipe'][recipe]['cropId'] is None
        field = 'belongingId' if intro else 'itemId'
        value = row[field]
        if row['amount'] <= 0:
            error('ingredient', rid, 'amount', 'E_INGREDIENT', '用量须为正数')
        if value is None or (row['itemId'] is not None and row['belongingId'] is not None):
            error('ingredient', rid, field, 'E_INGREDIENT', '首餐只用随身食材，日常只用库存收成，两列只能填一列')
            continue
        if not intro and value not in produce:
            error('ingredient', rid, field, 'E_INGREDIENT', '日常食材必须为作物收成')
        if value in ingredients[recipe]:
            error('ingredient', rid, field, 'E_INGREDIENT', '同一道菜请合并相同用料')
        ingredients[recipe].add(value)
    mains = set()
    for rid, row in db['recipe'].items():
        crop = row['cropId']
        if crop in mains:
            error('recipe', rid, 'cropId', 'E_RECIPE', '每种主料只能绑定一道菜')
        mains.add(crop)
        if crop is None:
            if {db['belonging'][i]['key'] for i in ingredients[rid]} != {'rice', 'egg'}:
                error('recipe', rid, 'cropId', 'E_RECIPE', '首餐须使用随身白饭和鸡蛋')
        elif db['crop'][crop]['produceId'] not in ingredients[rid]:
            error('recipe', rid, 'cropId', 'E_RECIPE', '用料中必须包含本菜的主料收成')
        if row['method'] == 'simmer' and row['bowl'] not in ('南瓜', '萝卜'):
            error('recipe', rid, 'bowl', 'E_RECIPE', '炖煮菜需要已支持的碗面绘制类型')
        for field in ('label', 'desc'):
            placeholders('recipe', row, field, [] if crop is None else ['主料'])
    if not {None, 1001, 1002, 1003} <= mains:
        error('recipe', None, 'cropId', 'E_RECIPE', '请保留首餐和已有剧情所需的三道菜')
    for rid, row in db['cookRule'].items():
        for lo, hi in (('safeMin', 'safeMax'), ('bladeMin', 'bladeMax')):
            if not 0 <= row[lo] < row[hi] <= 1:
                error('cookRule', rid, hi, 'E_COOK', '判定区间须在 0 至 1 内且上限大于下限')
        if not row['safeMax'] <= row['warning'] <= 1:
            error('cookRule', rid, 'warning', 'E_COOK', '过热警戒线须在安全区上方且不超过 1')
        for field in ('heatTime', 'cuts', 'slash', 'warming', 'cooling', 'breakAfter', 'display', 'swing', 'bladeCooldown'):
            if row[field] <= 0:
                error('cookRule', rid, field, 'E_COOK', '时长、次数、速度与手势距离须为正数')


def validate_diet(db, parameters, error, placeholders):
    if set(db['dietRule']) != {1}:
        error('dietRule', None, 'id', 'E_DIET', '请保留一条编号为 1 的日常消耗规则')
    for rid, row in db['dietRule'].items():
        for field in ('perWork', 'workScale', 'restMinutes', 'restEnergy', 'batch', 'practice', 'berries'):
            if row[field] <= 0:
                error('dietRule', rid, field, 'E_DIET', '应为正数')
        for field in ('hourly', 'night', 'low', 'extraMinutes', 'cookMinutes', 'extraCook', 'hungryMood'):
            if row[field] < 0:
                error('dietRule', rid, field, 'E_DIET', '不能为负数')
        if not 0 <= row['start'] <= 100:
            error('dietRule', rid, 'start', 'E_DIET', '饱食度范围为 0 至 100')
        point = db['mapPoint'][row['foragePointId']]
        if db['zone'][point['zoneId']]['key'] != 'hill' or point['key'] not in {v['point'] for v in db['gather'].values()}:
            error('dietRule', rid, 'foragePointId', 'E_DIET', '山果应放在首日后闲置的后山采集点')
    for rid, event in db['lifeEvent'].items():
        if event['key'] in ('hoe', 'sow', 'water', 'harvest') and event['energy'] > 0:
            error('lifeEvent', rid, 'energy', 'E_DIET', '农活的精力变化必须为零或负数')
    bands = sorted(db['satietyBand'].values(), key=lambda v: v['min'])
    if [v['key'] for v in bands] != ['empty', 'hungry', 'peckish', 'normal', 'full'] or bands[0]['min'] != 0:
        error('satietyBand', None, 'min', 'E_DIET', '五档状态从空腹 0 开始，按下限严格递增')
    for v in bands:
        if v['min'] > 100 or v['cost'] <= 0 or not 0 < v['recovery'] <= 100:
            error('satietyBand', v['id'], 'cost', 'E_DIET', '下限不超过 100，消耗为正，睡醒精力为 1 至 100')
    expected = {rid for rid, r in db['recipe'].items() if r['cropId'] is not None}
    covered = set()
    standalone = set()
    for rid, v in db['mealFood'].items():
        recipe = v['recipeId']
        if recipe is not None:
            if recipe not in expected or recipe in covered or v['name'] is not None:
                error('mealFood', rid, 'recipeId', 'E_DIET', '家常菜按菜谱取名，每个菜谱只绑定一行')
            covered.add(recipe)
        else:
            standalone.add(v['key'])
            if not v['name']:
                error('mealFood', rid, 'name', 'E_DIET', '独立食物必须填写名称')
        if (v['price'] > 0) != (v['key'] in ('noodles', 'eggNoodles')):
            error('mealFood', rid, 'price', 'E_DIET', '只给面馆两种面设置正价格')
        for field in ('fullness', 'energy', 'mood', 'price'):
            if v[field] < 0:
                error('mealFood', rid, field, 'E_DIET', '恢复值和价格不能为负数')
    if expected != covered or standalone != {'noodles', 'eggNoodles', 'feast', 'berry', 'cake'}:
        error('mealFood', None, 'key', 'E_DIET', '请完整配置家常菜、面食、百家饭、山果和糯米糕')
    for v in db['mealText'].values():
        placeholders('mealText', v, 'text', parameters.get(v['key'], []), True)
    if parameters.keys() - {v['key'] for v in db['mealText'].values()}:
        error('mealText', None, 'key', 'E_DIET', '缺少必需的饮食提示')


def validate_seeds(db, parameters, error, placeholders):
    if set(db['seedRule']) != {1}:
        error('seedRule', None, 'id', 'E_SEED', '借种规则应有且只有一条 ID 为 1 的记录')
    for rid, rule in db['seedRule'].items():
        for field in ('loanCount', 'rescueCount', 'orderLimit', 'lowStock'):
            if not (0 if field == 'lowStock' else 1) <= rule[field] <= 9999:
                error('seedRule', rid, field, 'E_SEED', '借种量和订单上限为正数，余种门槛可为零，均不得超过 9999')
    for rid, offer in db['seedOffer'].items():
        if offer['price'] <= 0:
            error('seedOffer', rid, 'price', 'E_SEED', '种子进价须为正数')
    if set(db['crop']) != {r['cropId'] for r in db['seedOffer'].values()}:
        error('seedOffer', None, 'cropId', 'E_SEED', '种子摊须覆盖全部可种植作物')
    for row in db['seedText'].values():
        placeholders('seedText', row, 'text', parameters.get(row['key'], []), True)
    if parameters.keys() - {r['key'] for r in db['seedText'].values()}:
        error('seedText', None, 'key', 'E_SEED', '缺少必需的买种和借还提示')


def validate_controls(db, error):
    for rid, row in db['controlPreset'].items():
        for field, allowed in [('mode', ('stick', 'touch')), ('stick', ('fixed', 'free')), ('side', ('left', 'right'))]:
            if row[field] not in allowed:
                error('controlPreset', rid, field, 'E_CONTROL', '可用值 '+'、'.join(allowed))
        for field in ('music', 'effects'):
            if not 0 <= row[field] <= 1:
                error('controlPreset', rid, field, 'E_CONTROL', '音量限 0 至 1')
    for rid, row in db['buttonSize'].items():
        for field in ('stick', 'action', 'bike', 'maxWidth', 'maxHeight'):
            if row[field] is not None and row[field] <= 0:
                error('buttonSize', rid, field, 'E_CONTROL', '尺寸须为正数')
        fallback = row['maxWidth'] is None and row['maxHeight'] is None
        if (row['key'] == 'normal') != fallback:
            error('buttonSize', rid, 'key', 'E_CONTROL', '仅 normal 是无需宽高条件的默认尺寸')
    keys = set('WASDEBQ')
    tiles = set()
    for rid, row in db['hotkey'].items():
        key, tile = row['shortcut'], row['tile']
        if key is not None:
            if not re.fullmatch('[A-Z]', key) or key in keys:
                error('hotkey', rid, 'shortcut', 'E_CONTROL', '请使用一个未占用的大写字母，保留 WASD、E、B 和 Q')
            keys.add(key)
        elif row['key'] in ('map', 'leisure'):
            error('hotkey', rid, 'shortcut', 'E_CONTROL', '地图和闲趣须保留快捷键')
        if tile is not None:
            if tile not in range(9) or tile in tiles:
                error('hotkey', rid, 'tile', 'E_CONTROL', '图标须在九宫格范围内且不能重复')
            tiles.add(tile)
