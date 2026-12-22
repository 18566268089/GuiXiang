import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import sharp from 'sharp'
import {rows} from '../src/data/tables.mjs'
import {sprite} from '../src/shared/artwork.mjs'
import {drawing} from '../src/shared/satchel.mjs'

const root=resolve(import.meta.dirname,'..')

test('图集裁剪与画布实际取帧一致，每个行囊图标均指向已打包的图集',async()=>{
  const atlases=rows('atlas')
  for(const atlas of atlases){
    const metadata=await sharp(resolve(root,'assets/atlas',atlas.key+'.webp')).metadata()
    assert.equal(metadata.format,'webp')
    const frames=rows('sprite').filter(row=>row.atlasId===atlas.id)
    assert.equal(frames.length,atlas.count)
    for(const {frame,x,y,width,height} of frames){
      let crop
      sprite({drawImage:(_img,...args)=>{crop=args.slice(0,4)}},atlas.key,frame,0,0,10,10)
      assert.deepEqual(crop,[x,y,width,height])
      assert.ok(x>=0&&y>=0&&width>0&&height>0&&x+width<=metadata.width&&y+height<=metadata.height)
    }
  }
  for(const {key,tile} of rows('iconTile')){
    const sheet='goods'+(1+Math.floor(tile/20))
    assert.ok(atlases.some(row=>row.key===sheet))
    assert.ok(drawing(key).includes('var(--'+sheet+')'))
  }
})

// 与导表共用校验入口，在独立进程中只替换一张表的内存副本。
function validateCases(cases){
  const result=spawnSync(process.env.PYTHON||'python',['-B','-X','utf8','-c',`
import json,sys
from pathlib import Path
sys.path.insert(0,'tools/config')
from media_rules import validate
def read(filename):
    return json.loads(Path(filename).read_text(encoding='utf-8'))
schema=read('config/schema/tables.json')
source={key:{r['id']:r for r in read('config/generated/'+key+'.json')} for key in schema['tables']}
def check(db):
    errors=[]
    validate(db,schema,lambda *args:errors.append(args))
    return errors
assert not check(source),check(source)
for table,where,changes,expected in json.load(sys.stdin):
    db={**source,table:dict(source[table])}
    selected=[rid for rid,row in db[table].items() if where.items()<=row.items()]
    assert selected,(table,where)
    for rid in selected:
        if changes is None:
            del db[table][rid]
        else:
            db[table][rid]={**db[table][rid],**changes}
    errors=check(db)
    assert any([key,field]==expected for key,rid,field,code,message in errors),(table,changes,errors)
`],{cwd:root,encoding:'utf8',input:JSON.stringify(cases)})
  assert.equal(result.status,0,result.stdout+result.stderr)
}

test('资源导表拦截丢图、预加载遗漏、帧号缺口、越界裁剪和断开的图标关联',()=>{
  const one=table=>({id:rows(table)[0].id})
  validateCases([
    ['atlas',{key:'logo'},null,['atlas','key']],
    ['atlas',{key:'cookVertical'},null,['atlas','key']],
    ...['goods1','goods2','cookTomato','cookPantry','cookPlates1','cookPlates2','cookTools','cookCuts','leaseKeeper'].map(key=>
      ['atlas',{key},{preload:false},['atlas','preload']]),
    ['atlas',{key:'cover'},{key:'../cover'},['atlas','key']],
    ['atlas',{key:'castHome'},{preload:false},['atlas','preload']],
    ['sprite',one('sprite'),null,['atlas','count']],
    ['sprite',one('sprite'),{frame:200},['sprite','frame']],
    ['sprite',one('sprite'),{height:0},['sprite','height']],
    ['sprite',one('sprite'),{x:8000},['sprite','x']],
    ['recipe',one('recipe'),{tile:-1},['recipe','tile']],
    ['iconTile',{key:'bike'},{tile:80},['iconTile','tile']],
    ['iconTile',{key:'seed'},null,['iconTile','key']],
    ['iconBinding',one('iconBinding'),null,['iconBinding','key']],
    ['belonging',{key:'rice'},{art:'missing'},['belonging','art']]
  ])
})

test('声音导表拦截缺曲、无效节拍、断开的和声、未登记事件和错误音色参数',()=>{
  const one=table=>({id:rows(table)[0].id})
  validateCases([
    ['melody',{key:'标题'},{key:'片头'},['melody','key']],
    ['melody',{key:'冬'},{bpm:6},['melody','bpm']],
    ['bar',one('bar'),{position:17},['melody','id']],
    ['bar',one('bar'),{bass:300},['bar','bass']],
    ['note',one('note'),{step:8},['note','step']],
    ['note',one('note'),{step:7,duration:2},['note','duration']],
    ['note',{},null,['melody','id']],
    ['chord',one('chord'),{fourth:36},['chord','fourth']],
    ['rhythm',{group:0},null,['rhythm','group']],
    ['rhythm',one('rhythm'),{tone:4},['rhythm','tone']],
    ['effect',{event:'foot'},null,['effect','event']],
    ['effect',{type:'slide'},{hz2:0},['effect','hz2']],
    ['effect',{type:'pluck'},{note:null},['effect','note']],
    ['effect',{type:'rustle'},{attack:4},['effect','attack']],
    ['effect',one('effect'),{delay:-1},['effect','delay']],
    ['effect',one('effect'),{volume:2},['effect','volume']],
    ['repairStep',one('repairStep'),{sound:'missing'},['repairStep','sound']],
    ['townVisit',one('townVisit'),{sound:'missing'},['townVisit','sound']]
  ])
})
