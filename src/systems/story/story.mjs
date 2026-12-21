import {morningLines} from './morning.mjs'
import {chapterDialogue} from './conversations.mjs'
import {tripDialogue} from './trip-story.mjs'
import {walkDialogue} from './walk-story.mjs'

export const dialogue=Object.freeze({
  ...tripDialogue,
  ...walkDialogue,
  ...chapterDialogue('village'),
  morning:morningLines
})
