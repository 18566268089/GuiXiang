import {morningLines} from './morning.mjs'
import {chapterDialogue,careerDialogue} from './conversations.mjs'
import {tripDialogue} from './trip-story.mjs'
import {walkDialogue} from './walk-story.mjs'

export const dialogue=Object.freeze({
  ...careerDialogue,
  ...tripDialogue,
  ...walkDialogue,
  ...chapterDialogue('village'),
  morning:morningLines
})
