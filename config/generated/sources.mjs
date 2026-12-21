// 由 tools/config/export.py 生成，表结构见 config/schema/tables.json。
import table0 from './actor.json' with {type:'json'}
import table1 from './atlas.json' with {type:'json'}
import table2 from './bar.json' with {type:'json'}
import table3 from './belonging.json' with {type:'json'}
import table4 from './buttonSize.json' with {type:'json'}
import table5 from './castPose.json' with {type:'json'}
import table6 from './castSheet.json' with {type:'json'}
import table7 from './castTiming.json' with {type:'json'}
import table8 from './chapter.json' with {type:'json'}
import table9 from './chord.json' with {type:'json'}
import table10 from './clockRule.json' with {type:'json'}
import table11 from './coach.json' with {type:'json'}
import table12 from './controlPreset.json' with {type:'json'}
import table13 from './cookRule.json' with {type:'json'}
import table14 from './cookStep.json' with {type:'json'}
import table15 from './crop.json' with {type:'json'}
import table16 from './cue.json' with {type:'json'}
import table17 from './dialogueChoice.json' with {type:'json'}
import table18 from './dialogueLine.json' with {type:'json'}
import table19 from './dialogueSegment.json' with {type:'json'}
import table20 from './effect.json' with {type:'json'}
import table21 from './farmRule.json' with {type:'json'}
import table22 from './feedback.json' with {type:'json'}
import table23 from './gather.json' with {type:'json'}
import table24 from './gmRule.json' with {type:'json'}
import table25 from './guide.json' with {type:'json'}
import table26 from './hotkey.json' with {type:'json'}
import table27 from './iconBinding.json' with {type:'json'}
import table28 from './iconTile.json' with {type:'json'}
import table29 from './ingredient.json' with {type:'json'}
import table30 from './ink.json' with {type:'json'}
import table31 from './item.json' with {type:'json'}
import table32 from './itemHint.json' with {type:'json'}
import table33 from './lifeEvent.json' with {type:'json'}
import table34 from './lifeNote.json' with {type:'json'}
import table35 from './lifeRule.json' with {type:'json'}
import table36 from './mapBank.json' with {type:'json'}
import table37 from './mapDeck.json' with {type:'json'}
import table38 from './mapExit.json' with {type:'json'}
import table39 from './mapLane.json' with {type:'json'}
import table40 from './mapObject.json' with {type:'json'}
import table41 from './mapPoint.json' with {type:'json'}
import table42 from './mapPond.json' with {type:'json'}
import table43 from './mapResident.json' with {type:'json'}
import table44 from './mapSign.json' with {type:'json'}
import table45 from './mapSpawn.json' with {type:'json'}
import table46 from './mapStage.json' with {type:'json'}
import table47 from './mapTree.json' with {type:'json'}
import table48 from './mapWall.json' with {type:'json'}
import table49 from './melody.json' with {type:'json'}
import table50 from './mobileLabel.json' with {type:'json'}
import table51 from './neighbor.json' with {type:'json'}
import table52 from './newsTip.json' with {type:'json'}
import table53 from './node.json' with {type:'json'}
import table54 from './note.json' with {type:'json'}
import table55 from './opening.json' with {type:'json'}
import table56 from './photoRule.json' with {type:'json'}
import table57 from './pocket.json' with {type:'json'}
import table58 from './pond.json' with {type:'json'}
import table59 from './portraitCrop.json' with {type:'json'}
import table60 from './propCaption.json' with {type:'json'}
import table61 from './propRule.json' with {type:'json'}
import table62 from './propScene.json' with {type:'json'}
import table63 from './propStep.json' with {type:'json'}
import table64 from './propTarget.json' with {type:'json'}
import table65 from './recipe.json' with {type:'json'}
import table66 from './repairRule.json' with {type:'json'}
import table67 from './repairStep.json' with {type:'json'}
import table68 from './reward.json' with {type:'json'}
import table69 from './rewardLine.json' with {type:'json'}
import table70 from './rhythm.json' with {type:'json'}
import table71 from './season.json' with {type:'json'}
import table72 from './sprite.json' with {type:'json'}
import table73 from './story.json' with {type:'json'}
import table74 from './townCopy.json' with {type:'json'}
import table75 from './townStop.json' with {type:'json'}
import table76 from './townVisit.json' with {type:'json'}
import table77 from './tripAction.json' with {type:'json'}
import table78 from './tripNote.json' with {type:'json'}
import table79 from './tripStep.json' with {type:'json'}
import table80 from './villagePin.json' with {type:'json'}
import table81 from './zone.json' with {type:'json'}
export const sources={
  actor:table0,
  atlas:table1,
  bar:table2,
  belonging:table3,
  buttonSize:table4,
  castPose:table5,
  castSheet:table6,
  castTiming:table7,
  chapter:table8,
  chord:table9,
  clockRule:table10,
  coach:table11,
  controlPreset:table12,
  cookRule:table13,
  cookStep:table14,
  crop:table15,
  cue:table16,
  dialogueChoice:table17,
  dialogueLine:table18,
  dialogueSegment:table19,
  effect:table20,
  farmRule:table21,
  feedback:table22,
  gather:table23,
  gmRule:table24,
  guide:table25,
  hotkey:table26,
  iconBinding:table27,
  iconTile:table28,
  ingredient:table29,
  ink:table30,
  item:table31,
  itemHint:table32,
  lifeEvent:table33,
  lifeNote:table34,
  lifeRule:table35,
  mapBank:table36,
  mapDeck:table37,
  mapExit:table38,
  mapLane:table39,
  mapObject:table40,
  mapPoint:table41,
  mapPond:table42,
  mapResident:table43,
  mapSign:table44,
  mapSpawn:table45,
  mapStage:table46,
  mapTree:table47,
  mapWall:table48,
  melody:table49,
  mobileLabel:table50,
  neighbor:table51,
  newsTip:table52,
  node:table53,
  note:table54,
  opening:table55,
  photoRule:table56,
  pocket:table57,
  pond:table58,
  portraitCrop:table59,
  propCaption:table60,
  propRule:table61,
  propScene:table62,
  propStep:table63,
  propTarget:table64,
  recipe:table65,
  repairRule:table66,
  repairStep:table67,
  reward:table68,
  rewardLine:table69,
  rhythm:table70,
  season:table71,
  sprite:table72,
  story:table73,
  townCopy:table74,
  townStop:table75,
  townVisit:table76,
  tripAction:table77,
  tripNote:table78,
  tripStep:table79,
  villagePin:table80,
  zone:table81
}
export const batchId='6334ea5c83c429bf2a735d2e3d596ffe50d7c879cf40080f9b6fddcf0f8f271d'
