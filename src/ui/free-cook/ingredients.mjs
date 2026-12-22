export {art as foodArt} from './paint.mjs'

const icons={
  knife:'M3 7h12v10H5q-2 0-2-2zM15 8h6v3h-6M6 10h.1M4 14h10',
  pan:'M2 10q0 9 9 9t9-9zM18 10l4-4M7 7q-2-2 0-4M12 7q-2-2 0-4',
  swap:'M4 8h16l-4-4M20 16H4l4 4',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1M5 13l4 1M15 10l4-1M15 14l4-1',
  sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14M12 17v.1',
  basket:'M2 10h20l-3 10H5zM5 10l5-7M19 10l-5-7M8 13l.5 4M12 13v4M16 13l-.5 4',
  dish:'M2 17h20M5 20h14M3 15a9 9 0 0 1 18 0M12 6V3M10 3h4',
  undo:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  arrow:'M3 12h17m-6-6 6 6-6 6',
  down:'M12 2v18m-6-6 6 6 6-6',
  tick:'m3 12 6 6L21 5',
  close:'M5 5l14 14M19 5 5 19',
  flame:'M9 21C2 19 2 11 8 7q0 4 2 4 4-3 2-9c11 7 11 16 3 19 1-4-1-5-3-7 1 4-3 4-3 7Z',
  flip:'M2 15h16l4-4M6 18h8M4 11Q6 2 17 6l2 3m0-6v6h-6'
}
export function icon(id){return `<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[id]}"/></svg></i>`}
