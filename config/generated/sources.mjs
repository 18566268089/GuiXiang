// 由 tools/config/export.py 生成，表结构见 config/schema/tables.json。
import table0 from './actor.json' with {type:'json'}
import table1 from './atlas.json' with {type:'json'}
import table2 from './bar.json' with {type:'json'}
import table3 from './belonging.json' with {type:'json'}
import table4 from './blueprint.json' with {type:'json'}
import table5 from './buttonSize.json' with {type:'json'}
import table6 from './careerDish.json' with {type:'json'}
import table7 from './careerLine.json' with {type:'json'}
import table8 from './careerRule.json' with {type:'json'}
import table9 from './careerStart.json' with {type:'json'}
import table10 from './careerText.json' with {type:'json'}
import table11 from './castPose.json' with {type:'json'}
import table12 from './castSheet.json' with {type:'json'}
import table13 from './castTiming.json' with {type:'json'}
import table14 from './chapter.json' with {type:'json'}
import table15 from './chord.json' with {type:'json'}
import table16 from './clockRule.json' with {type:'json'}
import table17 from './coach.json' with {type:'json'}
import table18 from './controlPreset.json' with {type:'json'}
import table19 from './cookRule.json' with {type:'json'}
import table20 from './cookStep.json' with {type:'json'}
import table21 from './crop.json' with {type:'json'}
import table22 from './cue.json' with {type:'json'}
import table23 from './dialogueChoice.json' with {type:'json'}
import table24 from './dialogueLine.json' with {type:'json'}
import table25 from './dialogueSegment.json' with {type:'json'}
import table26 from './dietRule.json' with {type:'json'}
import table27 from './effect.json' with {type:'json'}
import table28 from './farmRule.json' with {type:'json'}
import table29 from './feedback.json' with {type:'json'}
import table30 from './freeDish.json' with {type:'json'}
import table31 from './freeIngredient.json' with {type:'json'}
import table32 from './freeOrder.json' with {type:'json'}
import table33 from './gather.json' with {type:'json'}
import table34 from './gmRule.json' with {type:'json'}
import table35 from './guide.json' with {type:'json'}
import table36 from './hotkey.json' with {type:'json'}
import table37 from './iconBinding.json' with {type:'json'}
import table38 from './iconTile.json' with {type:'json'}
import table39 from './ingredient.json' with {type:'json'}
import table40 from './ink.json' with {type:'json'}
import table41 from './item.json' with {type:'json'}
import table42 from './itemHint.json' with {type:'json'}
import table43 from './lifeEvent.json' with {type:'json'}
import table44 from './lifeNote.json' with {type:'json'}
import table45 from './lifeRule.json' with {type:'json'}
import table46 from './mapBank.json' with {type:'json'}
import table47 from './mapDeck.json' with {type:'json'}
import table48 from './mapExit.json' with {type:'json'}
import table49 from './mapLane.json' with {type:'json'}
import table50 from './mapObject.json' with {type:'json'}
import table51 from './mapPoint.json' with {type:'json'}
import table52 from './mapPond.json' with {type:'json'}
import table53 from './mapResident.json' with {type:'json'}
import table54 from './mapSign.json' with {type:'json'}
import table55 from './mapSpawn.json' with {type:'json'}
import table56 from './mapStage.json' with {type:'json'}
import table57 from './mapTree.json' with {type:'json'}
import table58 from './mapWall.json' with {type:'json'}
import table59 from './mealFood.json' with {type:'json'}
import table60 from './mealText.json' with {type:'json'}
import table61 from './melody.json' with {type:'json'}
import table62 from './mobileLabel.json' with {type:'json'}
import table63 from './neighbor.json' with {type:'json'}
import table64 from './newsTip.json' with {type:'json'}
import table65 from './node.json' with {type:'json'}
import table66 from './note.json' with {type:'json'}
import table67 from './opening.json' with {type:'json'}
import table68 from './photoRule.json' with {type:'json'}
import table69 from './pocket.json' with {type:'json'}
import table70 from './pond.json' with {type:'json'}
import table71 from './portraitCrop.json' with {type:'json'}
import table72 from './propCaption.json' with {type:'json'}
import table73 from './propRule.json' with {type:'json'}
import table74 from './propScene.json' with {type:'json'}
import table75 from './propStep.json' with {type:'json'}
import table76 from './propTarget.json' with {type:'json'}
import table77 from './recipe.json' with {type:'json'}
import table78 from './repairRule.json' with {type:'json'}
import table79 from './repairStep.json' with {type:'json'}
import table80 from './reward.json' with {type:'json'}
import table81 from './rewardLine.json' with {type:'json'}
import table82 from './rhythm.json' with {type:'json'}
import table83 from './satietyBand.json' with {type:'json'}
import table84 from './season.json' with {type:'json'}
import table85 from './seedOffer.json' with {type:'json'}
import table86 from './seedRule.json' with {type:'json'}
import table87 from './seedText.json' with {type:'json'}
import table88 from './shopFurniture.json' with {type:'json'}
import table89 from './shopGuest.json' with {type:'json'}
import table90 from './shopRule.json' with {type:'json'}
import table91 from './sprite.json' with {type:'json'}
import table92 from './story.json' with {type:'json'}
import table93 from './townCopy.json' with {type:'json'}
import table94 from './townStop.json' with {type:'json'}
import table95 from './townVisit.json' with {type:'json'}
import table96 from './tripAction.json' with {type:'json'}
import table97 from './tripNote.json' with {type:'json'}
import table98 from './tripStep.json' with {type:'json'}
import table99 from './villagePin.json' with {type:'json'}
import table100 from './zone.json' with {type:'json'}
export const sources={
  actor:table0,
  atlas:table1,
  bar:table2,
  belonging:table3,
  blueprint:table4,
  buttonSize:table5,
  careerDish:table6,
  careerLine:table7,
  careerRule:table8,
  careerStart:table9,
  careerText:table10,
  castPose:table11,
  castSheet:table12,
  castTiming:table13,
  chapter:table14,
  chord:table15,
  clockRule:table16,
  coach:table17,
  controlPreset:table18,
  cookRule:table19,
  cookStep:table20,
  crop:table21,
  cue:table22,
  dialogueChoice:table23,
  dialogueLine:table24,
  dialogueSegment:table25,
  dietRule:table26,
  effect:table27,
  farmRule:table28,
  feedback:table29,
  freeDish:table30,
  freeIngredient:table31,
  freeOrder:table32,
  gather:table33,
  gmRule:table34,
  guide:table35,
  hotkey:table36,
  iconBinding:table37,
  iconTile:table38,
  ingredient:table39,
  ink:table40,
  item:table41,
  itemHint:table42,
  lifeEvent:table43,
  lifeNote:table44,
  lifeRule:table45,
  mapBank:table46,
  mapDeck:table47,
  mapExit:table48,
  mapLane:table49,
  mapObject:table50,
  mapPoint:table51,
  mapPond:table52,
  mapResident:table53,
  mapSign:table54,
  mapSpawn:table55,
  mapStage:table56,
  mapTree:table57,
  mapWall:table58,
  mealFood:table59,
  mealText:table60,
  melody:table61,
  mobileLabel:table62,
  neighbor:table63,
  newsTip:table64,
  node:table65,
  note:table66,
  opening:table67,
  photoRule:table68,
  pocket:table69,
  pond:table70,
  portraitCrop:table71,
  propCaption:table72,
  propRule:table73,
  propScene:table74,
  propStep:table75,
  propTarget:table76,
  recipe:table77,
  repairRule:table78,
  repairStep:table79,
  reward:table80,
  rewardLine:table81,
  rhythm:table82,
  satietyBand:table83,
  season:table84,
  seedOffer:table85,
  seedRule:table86,
  seedText:table87,
  shopFurniture:table88,
  shopGuest:table89,
  shopRule:table90,
  sprite:table91,
  story:table92,
  townCopy:table93,
  townStop:table94,
  townVisit:table95,
  tripAction:table96,
  tripNote:table97,
  tripStep:table98,
  villagePin:table99,
  zone:table100
}
export const batchId='296353a3d443004f2b916d64a4394285d008c243e74177d9d4a4822fb04687a6'
