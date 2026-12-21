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
import table20 from './dietRule.json' with {type:'json'}
import table21 from './effect.json' with {type:'json'}
import table22 from './farmRule.json' with {type:'json'}
import table23 from './feedback.json' with {type:'json'}
import table24 from './gather.json' with {type:'json'}
import table25 from './gmRule.json' with {type:'json'}
import table26 from './guide.json' with {type:'json'}
import table27 from './hotkey.json' with {type:'json'}
import table28 from './iconBinding.json' with {type:'json'}
import table29 from './iconTile.json' with {type:'json'}
import table30 from './ingredient.json' with {type:'json'}
import table31 from './ink.json' with {type:'json'}
import table32 from './item.json' with {type:'json'}
import table33 from './itemHint.json' with {type:'json'}
import table34 from './lifeEvent.json' with {type:'json'}
import table35 from './lifeNote.json' with {type:'json'}
import table36 from './lifeRule.json' with {type:'json'}
import table37 from './mapBank.json' with {type:'json'}
import table38 from './mapDeck.json' with {type:'json'}
import table39 from './mapExit.json' with {type:'json'}
import table40 from './mapLane.json' with {type:'json'}
import table41 from './mapObject.json' with {type:'json'}
import table42 from './mapPoint.json' with {type:'json'}
import table43 from './mapPond.json' with {type:'json'}
import table44 from './mapResident.json' with {type:'json'}
import table45 from './mapSign.json' with {type:'json'}
import table46 from './mapSpawn.json' with {type:'json'}
import table47 from './mapStage.json' with {type:'json'}
import table48 from './mapTree.json' with {type:'json'}
import table49 from './mapWall.json' with {type:'json'}
import table50 from './mealFood.json' with {type:'json'}
import table51 from './mealText.json' with {type:'json'}
import table52 from './melody.json' with {type:'json'}
import table53 from './mobileLabel.json' with {type:'json'}
import table54 from './neighbor.json' with {type:'json'}
import table55 from './newsTip.json' with {type:'json'}
import table56 from './node.json' with {type:'json'}
import table57 from './note.json' with {type:'json'}
import table58 from './opening.json' with {type:'json'}
import table59 from './photoRule.json' with {type:'json'}
import table60 from './pocket.json' with {type:'json'}
import table61 from './pond.json' with {type:'json'}
import table62 from './portraitCrop.json' with {type:'json'}
import table63 from './propCaption.json' with {type:'json'}
import table64 from './propRule.json' with {type:'json'}
import table65 from './propScene.json' with {type:'json'}
import table66 from './propStep.json' with {type:'json'}
import table67 from './propTarget.json' with {type:'json'}
import table68 from './recipe.json' with {type:'json'}
import table69 from './repairRule.json' with {type:'json'}
import table70 from './repairStep.json' with {type:'json'}
import table71 from './reward.json' with {type:'json'}
import table72 from './rewardLine.json' with {type:'json'}
import table73 from './rhythm.json' with {type:'json'}
import table74 from './satietyBand.json' with {type:'json'}
import table75 from './season.json' with {type:'json'}
import table76 from './seedOffer.json' with {type:'json'}
import table77 from './seedRule.json' with {type:'json'}
import table78 from './seedText.json' with {type:'json'}
import table79 from './sprite.json' with {type:'json'}
import table80 from './story.json' with {type:'json'}
import table81 from './townCopy.json' with {type:'json'}
import table82 from './townStop.json' with {type:'json'}
import table83 from './townVisit.json' with {type:'json'}
import table84 from './tripAction.json' with {type:'json'}
import table85 from './tripNote.json' with {type:'json'}
import table86 from './tripStep.json' with {type:'json'}
import table87 from './villagePin.json' with {type:'json'}
import table88 from './zone.json' with {type:'json'}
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
  dietRule:table20,
  effect:table21,
  farmRule:table22,
  feedback:table23,
  gather:table24,
  gmRule:table25,
  guide:table26,
  hotkey:table27,
  iconBinding:table28,
  iconTile:table29,
  ingredient:table30,
  ink:table31,
  item:table32,
  itemHint:table33,
  lifeEvent:table34,
  lifeNote:table35,
  lifeRule:table36,
  mapBank:table37,
  mapDeck:table38,
  mapExit:table39,
  mapLane:table40,
  mapObject:table41,
  mapPoint:table42,
  mapPond:table43,
  mapResident:table44,
  mapSign:table45,
  mapSpawn:table46,
  mapStage:table47,
  mapTree:table48,
  mapWall:table49,
  mealFood:table50,
  mealText:table51,
  melody:table52,
  mobileLabel:table53,
  neighbor:table54,
  newsTip:table55,
  node:table56,
  note:table57,
  opening:table58,
  photoRule:table59,
  pocket:table60,
  pond:table61,
  portraitCrop:table62,
  propCaption:table63,
  propRule:table64,
  propScene:table65,
  propStep:table66,
  propTarget:table67,
  recipe:table68,
  repairRule:table69,
  repairStep:table70,
  reward:table71,
  rewardLine:table72,
  rhythm:table73,
  satietyBand:table74,
  season:table75,
  seedOffer:table76,
  seedRule:table77,
  seedText:table78,
  sprite:table79,
  story:table80,
  townCopy:table81,
  townStop:table82,
  townVisit:table83,
  tripAction:table84,
  tripNote:table85,
  tripStep:table86,
  villagePin:table87,
  zone:table88
}
export const batchId='91343cefb9a38b8e65539a5f68980ae9a60235583625469d5040d9de4342a340'
