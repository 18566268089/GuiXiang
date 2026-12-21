"""剧情分支、对话模板与旧进度约束。这里只登记程序支持的条件和结果。"""
from collections import defaultdict
from itertools import product
import re


TOKENS = set('playerName chief teacher noodles lessonCrop lessonNights lastMeeting lastGift pumpkin radish choy pumpkinSeed loanCount lessonSeed seedDebt rescueCount'.split())
CHOICES = {'teacher': {'holiday', 'unsure'}, 'request': {'truth', 'away'}, 'seedReturn': {'returnSeed', 'waitSeed'}}
CITY = ('向陈川坦白', '向陈川回避')
TEACHER = ('答假期', '答迷茫')
PICKUP = ('村长接站', '老师接站', '自己回去')
POSE_ACTOR = {
    'surprise': 'chief', 'showRoof': 'chief', 'offerSeeds': 'chief', 'pointToSoil': 'chief',
    'reachBoat': 'teacher', 'raiseBoat': 'teacher', 'paperBoat': 'teacher',
    'timetable': 'driver', 'bindBox': 'noodles', 'cutRubber': 'hardware',
    'divideChoy': 'noodles', 'stackBaskets': 'market'
}
LIGHT_CUES = {'lightOn': 'light', 'windowLit': 'lit'}
# 每一组由同一判断产生的互斥结果。一段可同时读取多项状态。
CASES = {
    'kettle': [('需要借种', '自有余种')],
    'notice': [('种子待还', '没有借种')],
    'seedThanks': [('买过南瓜籽', '另买种子', '只还种子')],
    'wet': [('待取件', '非待取件')],
    'porridge': [('已吃晚饭', '没吃晚饭')],
    'request': [CITY], 'chenChat': [CITY],
    'kitchenVisit': [('炒过菜心', '未炒菜心')],
    'ledger': [('只卖一把菜心', '其他交易'), ('取件后重游', '初次进镇')],
    'call': [PICKUP], 'reunion': [PICKUP], 'walkHome': [PICKUP],
    'lit': [('车票垫灯', '纸片垫灯')],
    'taught': [('一晚成熟', '多晚成熟')],
    'teacher': [TEACHER],
    'echo': [('隔天再见', '多日再见'), TEACHER, CITY],
    'gift': [('赠南瓜', '赠萝卜', '赠其他菜')],
    'chat': [('纸船未到岸', '闲谈甲', '闲谈乙', '闲谈丙')],
    'farmer': [('日序甲', '日序乙', '日序丙')],
    'first': [('第三天', '第三天后'), ('遇见老师', '未遇老师')],
}


def branches(key, chapter):
    if chapter == 'walk':
        if key == 'hardware':
            return [{'初访'}, {'重访', '重访带橡胶皮'}, {'重访', '重访已用橡胶皮'}]
        if key == 'tea':
            return [{'初访'}, {'重访', '重访未到傍晚'}, {'重访', '重访已到傍晚'}]
        if key == 'pier':
            return [{'初访', '初访纸船到岸'}, {'初访', '初访纸船未到岸'}, {'重访'}]
        return [{'初访'}, {'重访'}]
    return [set(path) for path in product(*CASES.get(key, []))]


def validate(db, schema, error):
    actors = db['actor']
    if 'castPose' in db:
        validate_animation(db, error)
    for rid, actor in actors.items():
        if not re.fullmatch(r'[a-z][a-zA-Z0-9]*', actor['key']):
            error('actor', rid, 'key', 'E_ACTOR', '角色键必须以小写英文字母开头，后接英文字母或数字')
        for field in ('name', 'fullName'):
            if actor[field] and re.search(r"""[&<>"'\x00-\x1f]""", actor[field]):
                error('actor', rid, field, 'E_ACTOR', '角色称呼不能含引号、控制符或 <>&')
        if actor['key'] == 'player' and not actor['fullName']:
            error('actor', rid, 'fullName', 'E_ACTOR', '主角须填写姓名')
        if actor['age'] is not None and actor['age'] < 0:
            error('actor', rid, 'age', 'E_ACTOR', '角色年龄不得为负')
        if actor['portrait'] is not None and actor['portrait'] not in range(12):
            error('actor', rid, 'portrait', 'E_ART', '头像格序超出当前图集范围 0–11')

    choices, lines = defaultdict(list), defaultdict(list)
    for rid, option in db['dialogueChoice'].items():
        choices[option['lineId']].append(option)
        if option['position'] <= 0:
            error('dialogueChoice', rid, 'position', 'E_ORDER', '选项次序应为正整数')
        if re.search(r'[<>&]', option['label']):
            error('dialogueChoice', rid, 'label', 'E_TEXT', '选项不能包含 <>&')

    for rid, line in db['dialogueLine'].items():
        lines[line['segmentId']].append(line)
        if line['step'] <= 0:
            error('dialogueLine', rid, 'step', 'E_ORDER', '显示次序应为正整数')
        if line['legacyLine'] is not None and line['legacyLine'] < 0:
            error('dialogueLine', rid, 'legacyLine', 'E_MIGRATION', '旧行号应为非负整数，新行留空')
        words = line['text']
        if bool(words) == bool(choices[rid]):
            error('dialogueLine', rid, 'text', 'E_CHOICE', '一条对白只能有台词或回答选项，且必须提供其中一种')
        if words:
            rest = re.sub(r'\{(\w+)\}', lambda m: '' if m[1] in TOKENS else m[0], words)
            if '{' in rest or '}' in rest:
                error('dialogueLine', rid, 'text', 'E_TEMPLATE', '占位符不可用或花括号不匹配')
    for rid, segment in db['dialogueSegment'].items():
        key = segment['key']
        partner = actors.get(segment['partnerId'], {}).get('key')
        paths = branches(key, segment['chapter'])
        allowed = set().union(*paths)
        questions = []
        for line in lines[rid]:
            if line['condition'] and line['condition'] not in allowed:
                error('dialogueLine', line['id'], 'condition', 'E_CONDITION', '此条件不适用于剧情段 '+key)
            cue = line['cue']
            if cue in LIGHT_CUES:
                if partner or LIGHT_CUES[cue] != key:
                    error('dialogueLine', line['id'], 'cue', 'E_MOTION', '点灯提示只能用于对应的独白段落')
            elif cue and (cue not in POSE_ACTOR or POSE_ACTOR[cue] != partner):
                error('dialogueLine', line['id'], 'cue', 'E_MOTION', '动作原画与剧情段的交谈对象不符')
            options = choices[line['id']]
            if options:
                questions.append(line)
                if line['condition'] or len(options) != 2 or {r['effect'] for r in options} != CHOICES.get(key):
                    error('dialogueLine', line['id'], 'text', 'E_CHOICE', '选择节点须无显示条件，含本段支持的两种不同回答结果')
        if len(questions) != int(key in CHOICES):
            error('dialogueSegment', rid, 'key', 'E_CHOICE', '选择节点数量与本段要求不符')
        if questions:
            for line in lines[rid]:
                if line['condition'] and line['step'] <= questions[0]['step']:
                    error('dialogueLine', line['id'], 'step', 'E_CHOICE', '回答后的分支对白不能出现在选择前')
        for path in paths:
            active = [row for row in lines[rid] if not row['condition'] or row['condition'] in path]
            if not active:
                error('dialogueSegment', rid, 'key', 'E_EMPTY', '存在没有对白的分支')
                break
            for field in ('step', 'legacyLine'):
                seen = set()
                for row in active:
                    value = row[field]
                    if value is not None and value in seen:
                        error('dialogueLine', row['id'], field, 'E_ORDER', '同一路径的对白次序或旧行号重复')
                        break
                    seen.add(value)


def validate_animation(db, error):
    actors, sheets = db['actor'], db['castSheet']
    for rid, row in sheets.items():
        if not re.fullmatch(r'[a-zA-Z][a-zA-Z0-9_-]*', row['key']):
            error('castSheet', rid, 'key', 'E_ART', '原画键不能包含路径或扩展名')
        for field in ('columns', 'rows'):
            if row[field] <= 0:
                error('castSheet', rid, field, 'E_ART', '帧组行列数须为正整数')
    slots = set()
    for rid, row in db['portraitCrop'].items():
        slot = actors.get(row['actorId'], {}).get('portrait')
        if slot is None or slot in slots:
            error('portraitCrop', rid, 'actorId', 'E_ART', '头像必须对应人物表中的唯一格号')
        slots.add(slot)
        if row['size'] <= 0 or row['top'] < 0 or row['cx'] < row['size']//2:
            error('portraitCrop', rid, 'size', 'E_ART', '头像取景边长须为正，左上角须在画内')
    if slots != set(range(12)):
        error('portraitCrop', None, 'actorId', 'E_ART', '现有头像图集的十二个格位均需登记')

    def motion_error(rid, field, message):
        error('castPose', rid, field, 'E_MOTION', message)

    groups = defaultdict(list)
    for rid, pose in db['castPose'].items():
        role = 'scene' if pose['actorId'] is None else actors.get(pose['actorId'], {}).get('key')
        if role is None:
            continue  # 缺失引用由统一校验报告。
        key = pose['key']
        groups[role, key].append(pose)
        sheet = sheets.get(pose['sheetId'])
        if sheet and not 0 <= pose['frame'] < sheet['rows'] * sheet['columns']:
            motion_error(rid, 'frame', '帧号越界，原画第一格的编号为 0')
        if not 0 <= pose['anchor'] <= 100:
            motion_error(rid, 'anchor', '脚底横向百分比应在 0 到 100 之间')
        if pose['height'] <= 0 or pose['order'] <= 0:
            motion_error(rid, 'height', '显示次序和画高须为正数')

    # 由程序按相位索引的动作保留指定帧数。按时间或进度播放的序列可以自由增减帧。
    fixed = {
        'scene': dict.fromkeys(POSE_ACTOR, 1),
        'player': dict.fromkeys(('bagup', 'bagdown', 'boxup', 'boxdown', 'reachBoat', 'thought',
                                 'speak', 'listen'), 1)
    }
    fixed['scene'].update(dict.fromkeys(('passer', 'chiefCart', 'teacherCart', 'children'), 4))
    fixed['player'].update({'bagside': 2, 'boxside': 2})
    fixed['player'].update({k+d: 4 for k in ('walk', 'run', 'ride') for d in ('up', 'down', 'side')})
    timed = {'scene': ['pavilion', 'playground'], 'player': ['idleup', 'idledown', 'idleside']}
    work = {'hoe', 'water', 'sow', 'gather', 'pickChoy', 'pullRadish', 'liftPumpkin'}
    for role in 'noodles driver market chief teacher hardware tailor tea books ferry cargoShed'.split():
        fixed[role] = {'listen': 1, 'speak': 1}
        timed[role] = ['work']
    for role, keys in fixed.items():
        for key, count in keys.items():
            if len(groups[role, key]) != count:
                motion_error(None, 'key', f'{role}/{key} 须有 {count} 帧')
        required = set(timed[role]) | (work if role == 'player' else set())
        for key in required:
            if not groups[role, key]:
                motion_error(None, 'key', f'缺少 {role}/{key} 动作')
    for (role, key), poses in groups.items():
        poses.sort(key=lambda row: row['order'])
        clocked, progress = key in timed.get(role, []), role == 'player' and key in work
        last = 0
        for row in poses:
            if not (clocked or progress or key in fixed.get(role, {})):
                motion_error(row['id'], 'key', '此角色不支持该动作')
            seconds, until = row['seconds'], row['until']
            if (seconds is not None) != clocked or (clocked and seconds <= 0):
                motion_error(row['id'], 'seconds', '仅计时序列填写正数停留秒数')
            if (until is not None) != progress or (progress and not last < until <= 1):
                motion_error(row['id'], 'until', '仅劳动动作按顺序填写严格递增的截止进度')
            last = until or last
        if progress and poses and last != 1:
            motion_error(poses[-1]['id'], 'until', '劳动动作最后一帧须持续到进度 1')
    if len(db['castTiming']) != 1:
        error('castTiming', None, 'id', 'E_MOTION', '动作节奏须有且仅有一行')
    for rid, row in db['castTiming'].items():
        if not (0 <= row['inputDelay'] <= row['captionDelay'] <= row['motion']*1000):
            error('castTiming', rid, 'inputDelay', 'E_MOTION', '操作间隔应不晚于对白延时，二者均应在劳动时长内')
        if not (0 <= row['sprayStart'] < row['sprayEnd'] <= row['motion']):
            error('castTiming', rid, 'sprayStart', 'E_MOTION', '水流的开始和结束须在劳动时长内')
        if not (0 < row['listenEnd'] < row['speakEnd'] < row['nearCycle']) or row['nearRadius'] <= 0:
            error('castTiming', rid, 'nearCycle', 'E_MOTION', '近身范围须为正，并按倾听、交谈、周期递增')
