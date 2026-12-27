// Path, name, what the place is about.
export const places=[
  ['','Home','Identity'],
  ['work','The Workshop','Engineering'],
  ['achievements','The Memory Wall','Journey'],
  ['cafe','The Coffee Shop','Conversation'],
  ['library','The Reading Room','Curiosity'],
  ['on-repeat','On Repeat','Music'],
  ['review','Professional review','Thirty seconds']
] as const
export type Room=typeof places[number][0]
const path=location.pathname.replace(/^\/+/, '/').replace(/index\.html$/,'').replace(/\/$/,'')
// Old bookmarks. The production build also emits a static redirect for this path.
if(path.endsWith('/memories'))location.replace(path.slice(0,-8)+'achievements/'+location.search+location.hash)
export const room:Room=places.find(([key])=>key && path.endsWith('/'+key))?.[0]??''
const base=room?path.slice(0,-room.length):path+'/'
export const site=(key='')=>base+key.replace(/^\//,'')
// Pages without their own hash routing open On Repeat in place. Others link to its page.
export const listening=['','cafe','library'].includes(room)
export const records=listening?'#on-repeat':site('on-repeat/')
