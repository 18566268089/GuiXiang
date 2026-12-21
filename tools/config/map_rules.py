"""地图的跨表约束。与脚本、存档和镇图图章绑定的键不可通过改名搬动。"""
from collections import defaultdict
import math
import re


def validate(db, schema, error):
    def fail(table, rid, field, message):
        error(table, rid, field, 'E_MAP', message)

    def key(table, rid):
        return db[table].get(rid, {}).get('key')

    def check_keys(table, actual, required, field='id'):
        missing = set(required) - set(actual)
        if missing:
            fail(table, None, field, '缺少游戏使用的记录 '+', '.join(sorted(missing)))

    zones = db['zone']
    area = {row['key']: rid for rid, row in zones.items()}
    town = {'town', 'school', 'street', 'wharf'}
    check_keys('zone', area, town | {'station', 'home', 'room', 'hill', 'farm', 'center'}, 'key')
    for rid, row in zones.items():
        if not re.fullmatch('[a-z][a-zA-Z0-9]*', row['key']) or row['key'] in {'constructor','toString','valueOf'}:
            fail('zone', rid, 'key', '区域键须为英文小写开头的程序短键')
        if (row['key'] in town) != (row['region'] == 'town'):
            fail('zone', rid, 'region', '区域所属大区与镇图或村子不符')
        if min(row['side'], row['top'], row['bottom']) < 0 or row['width'] <= row['side']*2 or row['height'] <= row['top']+row['bottom']:
            fail('zone', rid, 'width', '场景尺寸与留边须保留可行走区域')
        if (row['seed'] is None) != (row['key'] == 'room'):
            fail('zone', rid, 'seed', '屋外须填写地表种子，屋内留空')

    # 地图标记会作为 HTML 属性或文本使用，不接收 HTML 片段。
    for name in ('zone','mapPoint','mapSign','townVisit','townStop','townCopy'):
        for rid, row in db[name].items():
            for field, value in row.items():
                if isinstance(value, str) and re.search(r"""[<>&"'\x00-\x1f]""", value):
                    fail(name, rid, field, '地图文本和键不能包含标签、引号或控制字符')

    points = db['mapPoint']
    anchors = {}
    portals = {}
    for rid, row in points.items():
        zid, name, dest = row['zoneId'], row['key'], row['toId']
        anchors[zid, name] = rid
        if name.startswith('go-') or dest is not None:
            if dest == zid or dest not in zones or name != 'go-'+zones[dest]['key']:
                fail('mapPoint', rid, 'toId', '出口键须为 go- 加目的地区域键，且不得指向自身')
            else:
                portals[rid] = zid, dest
        elif not re.fullmatch('[a-zA-Z][a-zA-Z0-9]*', name):
            fail('mapPoint', rid, 'key', '交互点使用程序短键')
        elif not row['label'] and name not in ('teacher','chief') and not name.startswith('plot'):
            fail('mapPoint', rid, 'label', '缺少交互标记')
        if row['radius'] <= 0:
            fail('mapPoint', rid, 'radius', '交互半径须为正数')
    for zid, z in zones.items():
        check_keys('mapPoint', [k for a, k in anchors if a == zid],
                   {'room':['lamp','stove','bed'], 'farm':['chief','crate'], 'home':['chief'],
                    'hill':['wood0','wood1','wood2','vine'], 'center':['pond','teacher','rod']}.get(z['key'], []), 'key')
    # 这些地点在旧档、手绘镇图、引导或传送中已按短键引用。允许重设新坐标。
    for src, required in {'home':('station','hill','center','farm','room'),
                          'town':('station','street','wharf'), 'school':('street','wharf')}.items():
        for target in required:
            if (area.get(src),area.get(target)) not in portals.values():
                fail('mapPoint',None,'key','缺少剧情通路 '+src+' → '+target)
    dynamic={(r['pointId'],r['when']) for r in db['mapSign'].values()}
    for z, name, states in [('home','go-room',('day','ready')),('room','lamp',('done','opened','night'))]:
        for state in states:
            if (anchors.get((area.get(z),name)),state) not in dynamic:
                fail('mapSign',None,'when','缺少动态标记 '+name+'/'+state)
    plots = {(a, k) for a,k in anchors if k.startswith('plot')}
    if plots != {(area.get('farm'), 'plot'+str(i)) for i in range(schema['mapPlotCount'])}:
        fail('mapPoint', None, 'key', '田垄交互点须从 plot0 开始连续覆盖所有地块')

    spawns = set()
    for rid, row in db['mapSpawn'].items():
        zid, src, origin = row['zoneId'], row['fromId'], row['origin']
        if src is None and origin not in ('start','bed') or src is not None and (origin is not None or (src, zid) not in portals.values()):
            fail('mapSpawn', rid, 'fromId', '落脚点须来自有效出口，或仅填写特殊来源 start、bed')
        landing = (zid, origin or src)
        if landing in spawns:
            fail('mapSpawn', rid, 'fromId', '同一来路存在多个落脚点')
        spawns.add(landing)
    for zid, row in zones.items():
        if (zid, 'start') not in spawns or (row['key']=='room' and (zid, 'bed') not in spawns):
            fail('zone', zid, 'key', '每张地图都需起点，屋内还需床边落脚点')

    links = {row['pointId']: row for row in db['mapExit'].values()}
    graph = defaultdict(set)
    used = set()
    for pid in portals:
        src, dest = portals[pid]
        if (dest, src) not in portals.values() or (dest, src) not in spawns:
            fail('mapPoint', pid, 'toId', '目标地图缺少来路对应的落脚点或返回出口')
        graph[src].add(dest)
        if pid not in links:
            fail('mapPoint', pid, 'key', '出口未登记通行方式')
    for pid, row in links.items():
        if pid not in portals:
            fail('mapExit', row['id'], 'pointId', '只能引用出口交互点')
            continue
        src, dest = portals[pid]
        cross = zones[src]['region'] != zones[dest]['region']
        expected = 'bus' if cross else 'door' if zones[dest]['key']=='room' else 'foot'
        if row['passage'] != expected or cross and {src,dest} != {area.get('town'),area.get('station')}:
            fail('mapExit', row['id'], 'passage', '只有两站之间可坐车，进屋走门，其余出口步行')
        if (row['direction'] is not None) != (expected == 'foot'):
            fail('mapExit', row['id'], 'direction', '仅步行出口须填写朝向')
        if (src,row['priority']) in used:
            fail('mapExit', row['id'], 'priority', '同一区域的出口优先级重复')
        used.add((src,row['priority']))
    reachable, pending = set(), [area.get('station')]
    while pending:
        src = pending.pop()
        if src not in reachable:
            reachable.add(src)
            pending.extend(graph[src] - reachable)
    for zid in zones.keys() - reachable:
        fail('zone', zid, 'key', '车站无法抵达该区域')

    residents = set()
    for rid, row in db['mapResident'].items():
        actor = key('actor',row['actorId'])
        where = (row['zoneId'],actor)
        if where not in anchors and where != (area.get('town'),'driver'):
            fail('mapResident',rid,'actorId','角色与本区交互点不匹配')
        residents.add(where)
    if (area.get('town'),'driver') not in residents:
        fail('mapResident',None,'actorId','缺少镇客运站的司机站位')
    for zid, name in anchors:
        if name in {'chief','teacher','market','noodles','hardware','tea','tailor','books','ferry','cargoShed'} and (zid, name) not in residents:
            fail('mapPoint',anchors[zid,name],'key','缺少对应人物站位')
    talks={r['key'] for r in db['dialogueSegment'].values()}
    stages=set()
    for rid, row in db['mapStage'].items():
        if row['talk'] not in talks:
            fail('mapStage',rid,'talk','对应的剧情段不存在')
        stages.add((key('zone',row['zoneId']),key('actor',row['actorId']),row['talk']))
    for z,actor,talk in [('station','driver','outward'),('center','teacher','teacher'),('town','noodles','parcel')]:
        if (z,actor,talk) not in stages:
            fail('mapStage',None,'talk','缺少剧情站位 '+talk)
    for table in ('mapPoint','mapSpawn','mapStage','mapResident'):
        for rid, row in db[table].items():
            zone = zones.get(row['zoneId'])
            if zone:
                for x,y in [('x','y'),*([('tx','ty')] if table=='mapPoint' else [])]:
                    if not (0 <= row[x] <= zone['width'] and 0 <= row[y] <= zone['height']):
                        fail(table,rid,x,'坐标超出场景')
    validate_layout(db,area,fail)
    validate_town(db,check_keys,fail)


def validate_layout(db,area,fail):
    frames={r['key']:r['count'] for r in db['atlas'].values() if r['preload']}
    solids=defaultdict(list)
    for rid, row in db['mapObject'].items():
        name = row['atlas']
        if not 0 <= row['tile'] < frames.get(name,0):
            fail('mapObject',rid,'tile','图集未登记、未预载或帧序号越界')
        if min(row['width'],row['height']) <= 0:
            fail('mapObject',rid,'width','物件宽高必须为正')
        # 与 geography.bounds 一致，保留房檐、树冠可穿过的范围。
        large = name in ('houses','cottages','district')
        w = row['width']*(.425 if large else .43)
        h = row['height']*(.66 if large else .21 if name=='banks' else .42)
        x,y = row['x'],row['y']
        solids[row['zoneId']].append((x-w-5,y-h-5,x+w+5,y+3))
    for rid,row in db['mapTree'].items():
        if row['size'] <= 0 or not 0 <= row['tile'] < frames.get('trees',0):
            fail('mapTree',rid,'tile','树木尺寸或帧序号无效')
        x,y=row['x'],row['y']
        solids[row['zoneId']].append((x-16,y-21,x+16,y+3))
    for row in db['mapResident'].values():
        if row['solid']:
            x,y=row['x'],row['y']
            solids[row['zoneId']].append((x-20,y-16,x+20,y+6))
    for table in ('mapDeck','mapWall'):
        for rid,row in db[table].items():
            if row['left']>=row['right'] or row['top']>=row['bottom']:
                fail(table,rid,'left','左上与右下坐标颠倒或区域为空')
            if table=='mapWall':
                solids[row['zoneId']].append((row['left'],row['top'],row['right'],row['bottom']))
            elif row['zoneId']!=area.get('wharf') or row['margin']<0 or row['left']+2*row['margin']>=row['right'] or row['top']+row['topInset']>=row['bottom']-row['bottomInset']:
                fail(table,rid,'margin','栈桥只用于河埠，须保留可行走宽度与长度')
    ponds={row['zoneId']:row for row in db['mapPond'].values()}
    for row in ponds.values():
        if min(row['rx'],row['ry']) <= 0:
            fail('mapPond',row['id'],'rx','池塘半径必须为正')
    paths=defaultdict(list)
    for rid,row in db['mapLane'].items():
        paths[row['zoneId'],row['path']].append(rid)
    for ids in paths.values():
        if len(ids)<2:
            fail('mapLane',ids[0],'path','每段街巷至少需要两个折点')
    decks=list(db['mapDeck'].values())
    if not decks:
        fail('mapDeck',None,'zoneId','缺少栈桥')
    banks=list(db['mapBank'].values())
    if len(banks)!=1 or banks[0]['zoneId']!=area.get('wharf') or min(banks[0]['periodA'],banks[0]['periodB'])<=0:
        fail('mapBank',None,'periodA','须配置唯一的河埠岸线，波形尺度为正')
        return
    b=banks[0]
    for table in ('mapSpawn','mapPoint'):
        for rid,row in db[table].items():
            z,x,y=row['zoneId'],row['x'],row['y']
            if z not in db['zone']:
                continue
            zone=db['zone'][z]
            blocked=not (zone['side']<=x<=zone['width']-zone['side'] and zone['top']<=y<=zone['height']-zone['bottom'])
            if z in ponds:
                p=ponds[z]
                if min(p['rx'],p['ry'])>0:
                    blocked |= math.hypot((x-p['x'])/(p['rx']+10),(y-p['y'])/(p['ry']+8))<1
            if z==area.get('wharf') and y>b['baseline']+b['ampA']*math.sin(x/b['periodA'])+b['ampB']*math.sin(x/b['periodB'])-b['margin']:
                blocked |= not any(d['left']+d['margin']<=x<=d['right']-d['margin'] and
                                   d['top']+d['topInset']<=y<=d['bottom']-d['bottomInset'] for d in decks)
            if blocked or any(l<=x<=r and t<=y<=bot for l,t,r,bot in solids[z]):
                fail(table,rid,'x','坐标落在不可行走区域中')


def validate_town(db,check_keys,fail):
    keys = 'title here locked visited openGuide lockedGuide busLabel continue exportSave returnGuide returnDetail exploreGuide progress firstVisit allSeen allNotice approach'
    check_keys('townCopy',[r['key'] for r in db['townCopy'].values()],keys.split(),'key')
    slots={'returnDetail':{'time'},'exploreGuide':{'place'},'progress':{'zone','seen','count'},'firstVisit':{'zone','note'}}
    for rid,row in db['townCopy'].items():
        tags = re.findall(r'\{(\w+)\}',row['text'])
        if set(tags)!=slots.get(row['key'],set()) or re.search('[{}]',re.sub(r'\{\w+\}','',row['text'])):
            fail('townCopy',rid,'text','文案占位符与用途不匹配')
    stamps={'town':'parcel noodles market seedShop go-station','street':'hardware tailor tea','wharf':'ferry pier cargoShed','school':'bell mail books'}
    for table in ('townStop','townVisit'):
        # 自营铺面是经营入口，不占用九处街坊见闻。
        stamps['street']='hardware tailor tea ownShop' if table=='townStop' else 'hardware tailor tea'
        actual=set()
        priorities=set()
        for rid,row in db[table].items():
            point=db['mapPoint'].get(row['pointId'])
            if point is None:
                continue
            zone=db['zone'].get(point['zoneId'],{}).get('key')
            if point['key'] not in stamps.get(zone,'').split() or (table=='townVisit' and zone=='town'):
                fail(table,rid,'pointId','镇图图章与区域、交互点不对应')
            actual.add(point['key'])
            pair=zone,row['priority']
            if pair in priorities:
                fail(table,rid,'priority','街区内地点顺序重复')
            priorities.add(pair)
        for zone,keys in stamps.items():
            if table=='townStop' or zone!='town':
                check_keys(table,actual,keys.split(),'pointId')
