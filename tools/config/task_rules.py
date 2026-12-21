"""核对任务落点、行程衔接、生活事件及其占位符。"""
import re

COMMON = {'teacher','chief','noodles','pumpkin','pumpkinSeed','lastOut','lastBack'}
TIMELINE = ('start','notice','out','box','met','back','home','done')
LIFE_KEYS = {
    'map': 'road gather first learn echo met farm',
    'journal': 'road gather first morning lesson paid sent echo met farm',
    'report': 'road first boat',
    'rhythm': 'road first free learn',
    'stage': 'road first gather learn town village trip',
    'profile': 'alone home condition',
    'farm': 'wild dug ripe ripeNoSeed wet dry growing stake locked sale',
}


def validate(db, schema, error):
    def require(key, field, keys):
        missing = set(keys) - {row[field] for row in db[key].values()}
        if missing:
            error(key, None, field, 'E_REQUIRED', '缺少 '+', '.join(sorted(map(str, missing))))

    def check_text(key, row, field, extra=()):
        value = row[field]
        if not value:
            return
        rest = re.sub(r'\{(\w+)\}', '', value)
        unknown = set(re.findall(r'\{(\w+)\}',value)) - COMMON - set(extra)
        if unknown or '{' in rest or '}' in rest or '<' in rest or '>' in rest:
            error(key, row['id'], field, 'E_TEMPLATE', '只能使用已登记的花括号变量和纯文本')

    for key in ('coach','lifeRule'):
        if len(db[key]) != 1:
            error(key, None, 'id', 'E_COUNT', '须恰好一条记录')
    for table,field in (('lifeEvent','key'),('guide','gate'),('tripAction','key'),
                      ('tripNote','key'),('neighbor','gate')):
        enum = schema['tables'][table]['fields'][field][5:-1]
        require(table, field, schema['enums'][enum])
    for rid, row in db['coach'].items():
        if row['ride'] <= 0 or not 0 <= row['lastOut'] + row['ride'] <= row['warn'] < row['lastBack']:
            error('coach',rid,'ride','E_BUS','单程须为正数，进镇最晚到达时刻不得晚于回村提醒，提醒须早于回村末班车')
        if not row['lastOut'] <= row['teaWarn'] <= row['warn']:
            error('coach',rid,'teaWarn','E_BUS','茶摊提醒须在进镇末班到回程提醒之间')
        for clock in db['clockRule'].values():
            if row['lastOut'] < clock['dayStart'] or row['lastBack'] + row['ride'] > clock['dayEnd']:
                error('coach',rid,'lastOut','E_BUS','进镇出发和回村到站时间须在当日可活动时段内')

    for rid,row in db['lifeRule'].items():
        if row['clearDays'] < 0 or row['openingWeather'] not in ('晴','阴','雨','雪'):
            error('lifeRule',rid,'openingWeather','E_WEATHER','固定天数不能为负，天气必须有对应图标')
        if row['entryLength'] < 110:
            error('lifeRule',rid,'entryLength','E_MIGRATION','历史日记允许 110 字，缩短上限需要提供旧档迁移方案')
        for source in ('lifeEvent','tripStep','story','townVisit'):
            for entry in db[source].values():
                text = entry.get('journal') or ''
                if len(text.encode('utf-16-le'))//2 > row['entryLength']:
                    error(source,entry['id'],'journal','E_LENGTH','日记超过单篇长度限制，会导致旧档无法续读')
    points = {(row['zoneId'],row['key']) for row in db['mapPoint'].values()}
    zones = {z['key']:z['id'] for z in db['zone'].values()}
    require('villagePin','zoneId',[zones[k] for k in ('farm','center','home','station','hill') if k in zones])
    for rid,row in db['villagePin'].items():
        for key in ('x','y'):
            if not 0 <= row[key] <= 100:
                error('villagePin',rid,key,'E_PIN','地标位置为 0 到 100 之间的百分数')
    dynamic = {'gather':'@missing','harvestSeed':'@ripe','harvest':'@ripe','dry':'@dry'}
    for rid,row in db['guide'].items():
        point = row['point']
        if point.startswith('@'):
            zone = 'hill' if point == '@missing' else 'farm'
            if dynamic.get(row['gate']) != point or row['zoneId'] != zones.get(zone):
                error('guide',rid,'point','E_TARGET','动态目标和条件或地图不一致')
        elif (row['zoneId'],point) not in points:
            error('guide',rid,'point','E_TARGET','该地图没有这个交互点')
        if row['gate']=='rest' and (row['tripPhase'] or row['rank']!=max(g['rank'] for g in db['guide'].values())):
            error('guide',rid,'rank','E_GUIDE','休息是最后的默认指引，需要在所有阶段可用并排在末位')
        extras = {'wood','woodTotal','vine','vineTotal','job','lessonSeed'}
        if row['gate'] in ('harvestSeed','harvest'):
            extras.add('ripe')
        if row['gate']=='dry':
            extras.add('dry')
        for field in ('title','detail'):
            check_text('guide',row,field,extras)

    for row in db['lifeEvent'].values():
        check_text('lifeEvent',row,'journal',('location',) if row['key']=='photo' else ())
    for row in db['neighbor'].values():
        check_text('neighbor',row,'text',('gift',))
    for row in db['tripNote'].values():
        check_text('tripNote',row,'text')
    notes = {(r['category'],r['key']) for r in db['lifeNote'].values()}
    for category, keys in LIFE_KEYS.items():
        for key in keys.split():
            if (category,key) not in notes:
                error('lifeNote',None,'key','E_REQUIRED',f'缺少 {category}.{key} 手记')
    for row in db['lifeNote'].values():
        extras = {'growing':('water','crop','nights'),'ripe':('crop','seeds'),'ripeNoSeed':('crop',)}
        check_text('lifeNote',row,'text',extras.get(row['key'],()) if row['category']=='farm' else ())
    if not db['newsTip']:
        error('newsTip',None,'id','E_REQUIRED','至少保留一条村报短讯')

    segments = {r['id'] for r in db['dialogueSegment'].values() if r['chapter']=='trip'}
    require('tripStep','segmentId',segments)
    steps = {r['segmentId']:r for r in db['tripStep'].values()}
    for rid,row in db['tripStep'].items():
        for field in ('journal','hint'):
            check_text('tripStep',row,field)
        if row['segmentId'] not in segments:
            error('tripStep',rid,'segmentId','E_STEP','须引用出行篇的剧情段')
        if row['nextStage'] is not None and (row['stage'] is None or
                TIMELINE.index(row['nextStage']) != TIMELINE.index(row['stage'])+1):
            error('tripStep',rid,'nextStage','E_STEP','不能跳过或回退出行阶段')
        action = db['tripAction'].get(row['actionId'])
        if action and (action['zoneId'] != row['zoneId'] or action['stage'] != (row['nextStage'] or row['stage'])):
            error('tripStep',rid,'actionId','E_STEP','后续互动必须与本段的地点和结束阶段一致')
    for rid,row in db['tripAction'].items():
        step = steps.get(row['nextId'])
        if not step or step['zoneId']!=row['zoneId'] or step['stage']!=row['stage']:
            error('tripAction',rid,'nextId','E_STEP','互动和续接剧情须在同一地点和阶段')
    if 'propScene' in db:
        validate_props(db,error,check_text)


# 画布每幕可响应的动作由绘制函数和剧情回调决定。顺序、布局、音效和提示由表提供。
PROP_ACTIONS = {
    'pole': ('push','pull'),
    'cargo': ('cargo umbrella leaf',),
    'slips': ('slide skip','return'),
    'phone': ('self chief xu',),
    'unbox': ('left right','left right','wool','lamp','switch'),
    'fold': ('ticket paper','crease','crease','crease','shim','switch'),
}
PROP_CAPTIONS = {
    'cargo': 'waybill destination cargoNumber leafNumber umbrellaNumber',
    'slips': 'arrival hotel station branch arrivalTime walk return',
    'phone': 'empty pocket',
    'unbox': 'book',
    'fold': 'ticketTitle route ticket paper',
    None: 'ledgerPage ledgerBook morning sum paid receipt day amount closeBook goods separator lamp putDown toggle lightOff lightOn',
}


def validate_props(db,error,check_text):
    if len(db['propRule'])!=1:
        error('propRule',None,'id','E_COUNT','须恰好一条操作规则')
    for rid,row in db['propRule'].items():
        check_text('propRule',row,'closeLabel')
        if not 0 < row['dragRatio'] <= 1:
            error('propRule',rid,'dragRatio','E_GESTURE','拖动比例须大于 0 且不超过 1')
        if not 0 <= row['tapRadius'] < 480:
            error('propRule',rid,'tapRadius','E_GESTURE','轻点容差须小于画布短边且不能为负')
        for field in ('settleMs','switchMs','finishMs','reducedMs'):
            if row[field]<0 or field=='settleMs' and row[field]==0:
                error('propRule',rid,field,'E_GESTURE','自动到位时长须为正，其他时长不能为负')

    scenes={r['id']:db['tripAction'][r['actionId']]['key'] for r in db['propScene'].values()}
    if set(scenes.values())!=set(PROP_ACTIONS):
        error('propScene',None,'actionId','E_PROP','每个画布互动都需要一条场景记录')
    for rid,row in db['propScene'].items():
        for field in ('place','title'):
            check_text('propScene',row,field)
        check_text('propScene',row,'progress',('step','total'))
        ranks={s['rank'] for s in db['propStep'].values() if s['sceneId']==rid}
        expected=PROP_ACTIONS.get(scenes[rid],())
        if ranks!=set(range(1,len(expected)+1)):
            error('propScene',rid,'actionId','E_PROP','引导步骤必须从 1 开始，且与画布各幕一一对应')
    for rid,row in db['propStep'].items():
        kind=scenes[row['sceneId']]
        rank=row['rank']
        expected=PROP_ACTIONS.get(kind,())
        targets=[t for t in db['propTarget'].values() if t['stepId']==rid]
        if 1<=rank<=len(expected) and {t['key'] for t in targets}!=set(expected[rank-1].split()):
            error('propStep',rid,'rank','E_PROP','当前画幕需要的热区为 '+expected[rank-1])
        if not targets or {t['rank'] for t in targets}!=set(range(1,len(targets)+1)):
            error('propStep',rid,'rank','E_PROP','操作热区顺序必须从 1 开始且连续')
        if (row['delayMs'] is None)!=(row['reminder'] is None) or (row['delayMs'] or 0)<0:
            error('propStep',rid,'delayMs','E_GESTURE','追加提示与非负等待时长须成对填写')
        if bool(row['variant'])!=bool(row['altHint'] or row['altProgress']) or (
                row['variant']=='paper' and kind!='fold' or row['variant']=='alone' and kind!='phone'):
            error('propStep',rid,'variant','E_PROP','分支文案须指定对应场景的条件')
        for field in ('hint','label','altHint','reminder'):
            check_text('propStep',row,field)
        check_text('propStep',row,'altProgress',('step','total'))
    sounds={r['event'] for r in db['effect'].values()}
    for rid,row in db['propTarget'].items():
        for pos,size,limit in (('x','w',800),('y','h',480)):
            if row[pos]<0 or row[size]<=0 or row[pos]+row[size]>limit:
                error('propTarget',rid,pos,'E_GESTURE','热区须有正宽高且位于 800 × 480 的画布内')
        if row['effect'] not in sounds:
            error('propTarget',rid,'effect','E_PROP','音效事件不存在')
        if bool(row['retry'])!=(row['key'] in ('leaf','umbrella')) or row['retry'] and row['rank']==1:
            error('propTarget',rid,'retry','E_PROP','错误纸箱须有重试提示，且不能作为默认操作')
        contact={'xu':'teacher','chief':'chief'}.get(row['key'])
        if db['actor'].get(row['actorId'],{}).get('key')!=contact:
            error('propTarget',rid,'actorId','E_PROP','联系人须与接站剧情人物相符，其他操作留空')
        check_text('propTarget',row,'label',('actor',) if contact else ())
        check_text('propTarget',row,'retry')

    captions={r['key']:scenes.get(r['sceneId']) for r in db['propCaption'].values()}
    expected={key:scene for scene,keys in PROP_CAPTIONS.items() for key in keys.split()}
    for key,scene in expected.items():
        if key not in captions or captions[key]!=scene:
            error('propCaption',None,'key','E_PROP','缺少题签或所属场景不符 '+key)
    for row in db['propCaption'].values():
        extra={'morning':('day',),'day':('day',),'sum':('amount',),'amount':('amount',),'goods':('item','count')}
        check_text('propCaption',row,'text',('player',) if row['sceneId'] else extra.get(row['key'],()))
