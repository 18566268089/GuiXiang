"""职业入门、传授菜谱、手艺图纸与餐馆。通用类型、外键和唯一列由导表器先检查。"""
from collections import defaultdict
import re


# 每个剧情入口挂在一位街坊身上。老屋的菜谱是独白，只有五个入口能处理最后的选择。
PARTNERS = {
    'cookXu': 'teacher', 'cookChen': 'noodles', 'cookBook': 'books', 'cookHome': None,
    'cookInvite': 'noodles', 'cookAgain': 'noodles', 'mendAsk': 'chief', 'mendReturn': 'chief',
    'mendPay': 'hardware', 'mendTeach': 'hardware', 'mendAgain': 'hardware',
}
CHOICES = {'cookInvite', 'cookAgain', 'mendPay', 'mendTeach', 'mendAgain'}
QUOTES = {'cookInvite': 'share', 'cookAgain': 'share', 'mendPay': 'fee'}
TOKEN = re.compile(r'\{([a-zA-Z]\w*)\}')

# 自由灶台的刀切轮廓和成品画法按键分派，菜名、原料搭配和对白由工作簿维护。
CUTTABLE = {'carrot', 'radish', 'ham', 'apple', 'tomato', 'chicken', 'tofu', 'pumpkin', 'potato', 'mushroom', 'greens'}
SEASONINGS = {'salt', 'soy', 'chili', 'sugar'}
FREE_METHODS = {
    'rice': ('rice', 'tomatoEgg', 'peaChicken'),
    'cake': ('cake', 'eggTofu', 'pumpkinPan'),
    'soup': ('soup', 'tomatoSoup', 'chickenSoup'),
    'fry': ('fry', 'fries', 'nuggets'),
    'steam': ('steam', 'steamedChicken', 'pumpkinCake'),
    'grill': ('grill', 'chickenSkewer', 'shrimpSkewer'),
    'bake': ('bake', 'pumpkinCookie', 'hamPastry'),
}


def validate(db, parameters, error):
    def keys(name, field, expected):
        present = set()
        for rid, row in db[name].items():
            present.add(row[field])
            if row[field] not in expected:
                error(name, rid, field, 'E_CAREER', '程序未定义对应行为')
        missing = set(expected) - present
        if missing:
            error(name, None, field, 'E_REQUIRED', '缺少程序使用的键 '+', '.join(sorted(missing)))

    keys('careerStart', 'key', {'xu', 'craft', 'partner', 'lease'})
    keys('careerText', 'key', parameters)
    keys('careerDish', 'key', {'xuDish', 'chenDish', 'bookDish', 'homeDish'})
    keys('blueprint', 'key', {'wedge', 'grip', 'basket'})
    keys('shopFurniture', 'key', set(FREE_METHODS) | {
        'pantry', 'prep', 'counter', 'table', 'chair', 'plant', 'decor', 'rug'
    })
    keys('freeIngredient', 'key', CUTTABLE | SEASONINGS | {'egg', 'rice', 'flour', 'shrimp', 'pea', 'noodles'})
    keys('freeDish', 'key', {k for group in FREE_METHODS.values() for k in group})
    keys('careerLine', 'scene', PARTNERS)
    for name in ('careerRule', 'shopRule'):
        if set(db[name]) != {1}:
            error(name, None, 'id', 'E_REQUIRED', '应且仅应有一条 ID 为 1 的记录')

    # 通用纯文本检查已经屏蔽尖括号、引号和空字符。物签和调试入口还会进入 HTML 属性。
    for name in ('careerStart', 'careerText', 'careerDish', 'careerLine', 'blueprint', 'shopGuest',
                 'shopFurniture', 'freeIngredient', 'freeDish', 'freeOrder'):
        for rid, row in db[name].items():
            for field, text in row.items():
                if not isinstance(text, str):
                    continue
                if text != text.strip() or re.search(r'[&\x01-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]', text):
                    error(name, rid, field, 'E_TEXT', '不能含首尾空白、控制字符或 HTML 实体')
                allowed = set()
                if name == 'careerText' and field == 'text':
                    allowed = set(parameters.get(row['key'], []))
                if name == 'shopGuest' and field == 'wish':
                    allowed = {'dish'}
                if name == 'careerLine' and field == 'text' and row['scene'] in QUOTES:
                    allowed = {QUOTES[row['scene']]}
                actual = set(TOKEN.findall(text))
                if actual - allowed or (name != 'careerLine' and actual != allowed) or re.search('[{}]', TOKEN.sub('', text)):
                    error(name, rid, field, 'E_PARAM', '请核对占位符，应使用 '+
                          (' '.join('{'+p+'}' for p in sorted(allowed)) or '纯文本'))
    validate_lines(db, error)
    validate_dishes(db, error)
    validate_free_cooking(db, error)
    validate_economy(db, error)


def validate_lines(db, error):
    groups = defaultdict(list)
    for rid, row in db['careerLine'].items():
        if rid in db['dialogueLine'] or rid in db['node']:
            error('careerLine', rid, 'id', 'E_ID', '与已有对白节点 ID 冲突，请使用独立编号')
        groups[row['scene']].append(row)
    for scene, lines in groups.items():
        lines.sort(key=lambda line: line['step'])
        partner = PARTNERS.get(scene)
        actors = set()
        for i, line in enumerate(lines, 1):
            rid = line['id']
            if i != line['step']:
                error('careerLine', rid, 'step', 'E_ORDER', '段内次序从 1 开始，不能跳号')
            actor = db['actor'][line['actorId']]['key'] if line['actorId'] else None
            actors.add(actor)
            if actor not in (None, 'player', 'thought', partner):
                error('careerLine', rid, 'actorId', 'E_ACTOR', '对白角色与当前剧情地点或交谈对象不符')
            if scene in CHOICES and i == len(lines):
                if actor != 'player' or line['text'] or not line['yes'] or not line['no'] or line['yes'] == line['no']:
                    error('careerLine', rid, 'yes', 'E_CHOICE', '末行由主角选择，正文留空并填写两项不同的回答')
            elif not line['text'] or line['yes'] or line['no']:
                error('careerLine', rid, 'text', 'E_CHOICE', '此行必须填写正文，不可填写选项')
        if partner and partner not in actors:
            error('careerLine', lines[0]['id'], 'actorId', 'E_ACTOR', '本段缺少交谈对象 '+partner)
        if scene in QUOTES and not any(QUOTES[scene] in TOKEN.findall(line['text'] or '') for line in lines):
            error('careerLine', lines[0]['id'], 'text', 'E_PARAM', '选择前需要说清费用，请补上 {'+QUOTES[scene]+'}')


def validate_dishes(db, error):
    tiles = {r['frame'] for r in db['sprite'].values() if db['atlas'][r['atlasId']]['key'] == 'meals'}
    items = {r['name'] for r in db['item'].values()}
    reserved = items | {r['key'] for r in db['mealFood'].values()}
    # 行囊用显示名选中物品，灶台用菜谱键记熟练度。两者都要避免覆盖旧菜和物品。
    labels = items | {r['name'] for r in db['mealFood'].values()} | {r['name'] for r in db['belonging'].values()}
    for recipe in db['recipe'].values():
        crop = db['crop'].get(recipe['cropId'])
        ingredient = db['item'][crop['produceId']]['name'] if crop else ''
        labels.add(recipe['label'].replace('{主料}', ingredient))
    for rid, dish in db['careerDish'].items():
        if dish['key'] in reserved:
            error('careerDish', rid, 'key', 'E_NAME', '菜谱键与食物键或行囊物品重名')
        if dish['label'] in labels:
            error('careerDish', rid, 'label', 'E_NAME', '菜名与已有菜品或行囊物品重名')
        labels.add(dish['label'])
        if dish['method'] != 'stir':
            error('careerDish', rid, 'method', 'E_RECIPE', '传授菜谱使用炒锅，炖煮另需提供汤碗画稿')
        if dish['tile'] not in tiles:
            error('careerDish', rid, 'tile', 'E_ART', '成品格序须在 meals 图集中存在')
        if dish['amount'] <= 0:
            error('careerDish', rid, 'amount', 'E_RECIPE', '每份菜的用料须为正数')
        if not 1 <= dish['fullness'] <= 100:
            error('careerDish', rid, 'fullness', 'E_RECIPE', '饱食恢复量应为 1–100')
        for field in ('energy', 'mood'):
            if dish[field] < 0:
                error('careerDish', rid, field, 'E_RECIPE', '精力和心情增量不能为负数')


def validate_free_cooking(db, error):
    food = {r['key']: r for r in db['freeIngredient'].values()}
    dishes = {r['key']: r for r in db['freeDish'].values()}
    ordered = {r['dish'] for r in db['freeOrder'].values()}
    for rid, item in db['freeIngredient'].items():
        if item['cost'] <= 0:
            error('freeIngredient', rid, 'cost', 'E_PRICE', '每份食材的购入价须为正数')
        if (item['key'] in SEASONINGS) != (item['kind'] == 'spice'):
            error('freeIngredient', rid, 'kind', 'E_KIND', '调料分类与可用调料不符')

    def forbidden(dish, key):
        return (key == 'chili' if dish['sweet'] else
                food[key]['kind'] == 'fruit' or key == 'sugar' and not dish['allowSugar'])

    for rid, dish in db['freeDish'].items():
        if dish['key'] not in FREE_METHODS[dish['method']]:
            error('freeDish', rid, 'method', 'E_RECIPE', '烹饪方式与菜谱的操作和成品画法不符')
        for field in ('main1', 'main2', 'board', 'cutFood'):
            key = dish[field]
            if key is None:
                continue
            if key not in food:
                error('freeDish', rid, field, 'E_REF_MISSING', '请填写食材表已有的食材键')
            elif field in ('board', 'cutFood') and key not in CUTTABLE:
                error('freeDish', rid, field, 'E_RECIPE', '该食材不支持上案板切配')
            elif field in ('main1', 'main2') and (key in SEASONINGS or forbidden(dish, key)):
                error('freeDish', rid, field, 'E_RECIPE', '主材不能是调料或本菜禁忌食材')
        if dish['main1'] == dish['main2']:
            error('freeDish', rid, 'main2', 'E_RECIPE', '两种主材不能相同')
        if bool(dish['cutFood']) != bool(dish['cut']):
            error('freeDish', rid, 'cut', 'E_RECIPE', '指定食材和切法须同时填写或同时留空')
        if dish['cutFood'] and dish['cutFood'] not in (dish['main1'], dish['main2']):
            error('freeDish', rid, 'cutFood', 'E_RECIPE', '指定切法的食材须为本菜主材')
        if dish['key'] not in ordered:
            error('freeDish', rid, 'key', 'E_REQUIRED', '每道菜至少要有一份街坊点单')

    if not ordered:
        error('freeOrder', None, 'id', 'E_REQUIRED', '至少保留一份街坊点单')
    for rid, order in db['freeOrder'].items():
        dish = dishes.get(order['dish'])
        if not dish:
            error('freeOrder', rid, 'dish', 'E_REF_MISSING', '请填写自由菜谱中已有的菜谱键')
        if not 0 <= order['face'] <= 9:
            error('freeOrder', rid, 'face', 'E_ART', '头像序号须在 0–9 之间')
        if order['want2'] and (not order['want1'] or order['want1'] == order['want2']):
            error('freeOrder', rid, 'want2', 'E_ORDER', '先填第一项，两个要求不能相同')
        for field in ('want1', 'want2'):
            key = order[field]
            if key is None or key == 'veg':
                continue
            if key not in food:
                error('freeOrder', rid, field, 'E_REF_MISSING', '口味请填食材键或蔬菜类别 veg')
            elif dish and (key in ('rice', 'flour', dish['main1'], dish['main2']) or forbidden(dish, key)):
                error('freeOrder', rid, field, 'E_ORDER', '额外口味不能要求主材、仅可作主材的米饭或面粉、菜谱禁忌')


def validate_economy(db, error):
    for rid, rule in db['careerRule'].items():
        for field in ('giftCount', 'inviteCount', 'repairFee', 'inviteRadius'):
            if rule[field] <= 0:
                error('careerRule', rid, field, 'E_CAREER', '须为正数')
        if rule['inviteCount'] > len(db['careerDish']):
            error('careerRule', rid, 'inviteCount', 'E_CAREER', '邀约所需菜谱不能超过传授菜谱总数')
        if rule['seedDay'] < 3:
            error('careerRule', rid, 'seedDay', 'E_CAREER', '买种指引应在第二天种地教学之后')
        if not 0 < rule['gripPercent'] < 100:
            error('careerRule', rid, 'gripPercent', 'E_CAREER', '护套省力百分比须为 1–99')
    bus = next(iter(db['coach'].values()), None)
    start = db['clockRule'].get(1)
    for name in ('blueprint', 'shopRule'):
        for rid, row in db[name].items():
            if row['minutes'] <= 0 or (bus and start and row['minutes'] > bus['lastBack']-start['dayStart']-bus['ride']):
                error(name, rid, 'minutes', 'E_CLOCK', '耗时须为正数，早上进镇后须能在末班车前完成一次')
    for rid, plan in db['blueprint'].items():
        intro = plan['key'] == 'wedge'
        if plan['lesson'] != intro:
            error('blueprint', rid, 'lesson', 'E_CRAFT', '仅木门楔是入门教学图纸')
        for field in ('fee', 'cost'):
            if (intro and plan[field]) or (not intro and plan[field] <= 0):
                error('blueprint', rid, field, 'E_CRAFT', '入门教学免费，后续图纸学费和材料费须为正数')
        sale = plan['key'] == 'basket'
        if (sale and plan['pay'] <= plan['cost']) or (not sale and plan['pay'] != 0):
            error('blueprint', rid, 'pay', 'E_CRAFT', '只有竹菜筐可交货，收入须高于材料费')
    for rid, item in db['shopFurniture'].items():
        if item['price'] <= 0:
            error('shopFurniture', rid, 'price', 'E_PRICE', '家什购入价须为正数')
    for rid, rule in db['shopRule'].items():
        for field in ('openCost', 'practice', 'servings', 'labor', 'serviceFee', 'partnerFee'):
            if rule[field] <= 0:
                error('shopRule', rid, field, 'E_SHOP', '须为正数')
        for field in ('markup', 'favoriteBonus', 'regularBonus'):
            if rule[field] < 0:
                error('shopRule', rid, field, 'E_SHOP', '加价与奖励不能为负数')
        if any(rule['serviceFee'] <= rule['partnerFee'] + rule['markup']*d['amount'] for d in db['careerDish'].values()):
            error('shopRule', rid, 'serviceFee', 'E_SHOP', '搭伙现买原料时，工钱须高于分账与全部原料加价之和')
    if not db['shopGuest']:
        error('shopGuest', None, 'id', 'E_REQUIRED', '至少保留一名来客')
    dishes = {d['key'] for d in db['careerDish'].values()}
    for rid, guest in db['shopGuest'].items():
        if guest['dishKey'] not in dishes:
            error('shopGuest', rid, 'dishKey', 'E_REF_MISSING', '口味须引用传授菜谱的键')
        if db['actor'][guest['actorId']]['key'] in ('player', 'thought'):
            error('shopGuest', rid, 'actorId', 'E_ACTOR', '来客须引用其他角色')
