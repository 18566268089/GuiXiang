"""跨工作簿引用和回村篇的玩法约束。仅校验，不填补内容。"""
from collections import defaultdict
import re


# 当前行囊界面仍将名称用于库存键和 data-key。迁完物品 ID 后可移除这些兼容约束。
RESERVED_NAMES = set('''__proto__ prototype constructor hasOwnProperty isPrototypeOf
    propertyIsEnumerable toString toLocaleString valueOf __defineGetter__ __defineSetter__
    __lookupGetter__ __lookupSetter__ egg 白饭 鸡蛋 车票 木板 藤条 橡胶皮 纸船 托运单 收菜小票'''.split())


def validate_save_ids(db, snapshot, error):
    """仅核对旧存档引用的身份及其绑定，不要求内容值或原表的物理顺序一致。"""
    version = snapshot['saveVersion']
    for key, required in snapshot['required'].items():
        for old in required:
            rid = old['id']
            record = db[key].get(rid)
            if record is None:
                error(key, None, 'id', 'E_MIGRATION',
                      f'{version} 依赖 {key}/{rid}，删除或重编号前须提供存档迁移方案')
                continue
            for field, value in old.items():
                if record[field] != value:
                    error(key, rid, field, 'E_MIGRATION',
                          f'{version} 原绑定值为 {value}，修改前须提供存档迁移方案')
    # 同一段内可移动发放时点。节点可达性另验，不绑定特定对白。
    grants = {(row['storyId'], row['rewardId']) for row in db['node'].values()}
    for grant in snapshot['requiredGrants']:
        story, reward = grant['storyId'], grant['rewardId']
        if story in db['story'] and (story, reward) not in grants:
            error('story', story, 'id', 'E_MIGRATION',
                  f'{version} 的剧情 {story} 仍须发放奖励组 {reward}，取消前须提供存档迁移方案')


def validate(db, schema, error):
    specs = schema['tables']
    for key, spec in specs.items():
        for fields in spec.get('unique', []):
            seen = {}
            for rid, row in db[key].items():
                values = tuple(row[f] for f in fields)
                if values in seen:
                    error(key, rid, fields[-1], 'E_UNIQUE', f'与记录 {seen[values]} 的 {fields} 重复')
                seen[values] = rid
        for field, kind in spec['fields'].items():
            if kind.startswith('ref<'):
                target = kind.removesuffix('?')[4:-1]
                for rid, row in db[key].items():
                    value = row[field]
                    if value is not None and value not in db[target]:
                        title = specs[target]['sheet']
                        error(key, rid, field, 'E_REF_MISSING', f'{title}中找不到 ID {value}，请检查引用或补录')

    for rid, item in db['item'].items():
        name = item['name']
        if name in RESERVED_NAMES or name.strip() != name or re.search(r"""[\x00-\x1f\x7f"'&<>]""", name):
            error('item', rid, 'name', 'E_NAME', '物品名不能使用内建物品名、程序保留键、首尾空格、控制符、引号或 <>&')
        price = item['sellPrice']
        if (item['kind'] == 'produce') != (price is not None) or (price is not None and price < 0):
            error('item', rid, 'sellPrice', 'E_PRICE', '仅收成填写单价，单价不能为负')

    bundles = defaultdict(set)
    for rid, line in db['rewardLine'].items():
        bundles[line['rewardId']].add(line['itemId'])
        if line['amount'] <= 0:
            error('rewardLine', rid, 'amount', 'E_RANGE', '赠送数量须为正数')
    for rid in db['reward']:
        if not bundles[rid]:
            error('reward', rid, 'id', 'E_EMPTY', '奖励组至少需要一条明细')

    def require_kind(key, rid, field, kind):
        item = db['item'].get(db[key][rid][field])
        if item and item['kind'] != kind:
            error(key, rid, field, 'E_KIND', '应引用物品分类 '+kind)

    for rid, crop in db['crop'].items():
        require_kind('crop', rid, 'seedId', 'seed')
        require_kind('crop', rid, 'produceId', 'produce')
        for field in ('nights', 'yield'):
            if crop[field] <= 0:
                error('crop', rid, field, 'E_RANGE', '浇水夜数与基础产量须为正数')
    for rid, cue in db['cue'].items():
        if cue['actor'] != 'chief':
            error('cue', rid, 'actor', 'E_ACTOR', '递种和指向田地仅村长可用')

    nodes = db['node']
    first_reward = None
    for sid, story in db['story'].items():
        current = story['entryId']
        owner = ('story', sid, 'entryId')
        reached = set()
        while current in nodes:
            node = nodes[current]
            if node['storyId'] != sid:
                error(*owner, 'E_CROSS_STORY', '入口或后续节点属于其他剧情段')
                break
            if current in reached:
                error(*owner, 'E_CYCLE', '剧情节点形成环路')
                break
            reached.add(current)
            if story['trigger'] == 'morningAtDoor' and first_reward is None:
                first_reward = node['rewardId']
            owner = ('node', current, 'nextId')
            current = node['nextId']
        for nid, node in nodes.items():
            if node['storyId'] == sid and nid not in reached:
                error('node', nid, 'id', 'E_UNREACHABLE', '从本段入口无法到达，请检查下一节点 ID')

    if len(db['farmRule']) != 1:
        duplicate = list(db['farmRule'])[1] if db['farmRule'] else None
        error('farmRule', duplicate, 'id', 'E_COUNT', '田垄规则须恰好一行')
    for rid, rule in db['farmRule'].items():
        require_kind('farmRule', rid, 'stakeItemId', 'material')
        if rule['plotCount'] != schema['mapPlotCount'] or rule['plotCount'] <= 0:
            error('farmRule', rid, 'plotCount', 'E_MAP', '地块数须与地图容量一致')
        for field in ('stakeCost', 'stakeBonus', 'seedReturn'):
            if rule[field] < (1 if field == 'stakeCost' else 0):
                error('farmRule', rid, field, 'E_RANGE', '搭架消耗须为正数，增产与留种不能为负')
        lesson = db['crop'].get(rule['lessonCropId'])
        if lesson and lesson['seedId'] not in bundles[first_reward]:
            error('farmRule', rid, 'lessonCropId', 'E_LESSON', '村长清晨发放的第一组奖励必须包含教学种子')
