export const places=[
  ['','The Curious Mind','Meet Gaurav'],
  ['cafe','The Coffee Table','Ask me anything'],
  ['library','The Reading Room','Browse the shelves'],
  ['achievements','The Milestone Wall','Explore the archive'],
  ['work','The Workshop','Open the case studies']
] as const
export type Room=typeof places[number][0]
const path=location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')
export const room:Room=places.find(([key])=>key && path.endsWith('/'+key))?.[0]??''
const base=room?path.slice(0,-room.length):path+'/'
export const site=(key='')=>base+key.replace(/^\//,'')

