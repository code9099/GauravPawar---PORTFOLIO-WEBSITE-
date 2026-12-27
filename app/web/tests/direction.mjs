// node --experimental-strip-types tests/direction.mjs (Node 22.16+)
import assert from 'node:assert/strict'
import { director } from '../src/scene/director.ts'
import { qualityWindow } from '../src/scene/quality.ts'
const take=director()
const frame=(chapter=0,call=false)=>take.frame(1/60,chapter,call,call?.52:0,false)
take.wink()
assert.equal(frame().mood,'Surprised')
for(let i=0;i<30;i++) frame()
take.wink()
for(let i=0;i<8;i++) frame()
assert.equal(frame().mood,'Knowing') // the greeting, not a second surprise
for(let i=0;i<45;i++) frame()
assert.equal(frame().mood,'Idle')
let frames=0,cancels=0
const pose={index:0,expose(){frames++},cancel(){cancels++}}
take.request(pose)
for(let i=0;i<90;i++){
  frame()
  take.expose({})
}
assert.equal(frames,1)
take.request(pose)
frame(100)
assert.equal(cancels,1)
assert.equal(frame(200,true).mood,'AnsweringPhone')
assert.equal(frame(200).mood,'Working')
assert.equal(frame(50).mood,'Focused')
assert.equal(frame().salute,0)
assert.equal(frame().mood,'Knowing')
for(let i=0;i<90;i++) frame()
take.navigate();assert.equal(frame().mood,'Curious')
take.navigate(true);assert.equal(frame().mood,'Knowing')
for(let i=0;i<100;i++) frame()
assert.equal(frame().mood,'Idle')
const quality=qualityWindow()
for(let i=0;i<80;i++) assert.equal(quality(1/20,false,1,.75,1,false,false),undefined)
let result
for(let i=0;i<12;i++)result=quality(1/30,true,1,.75,1,false,false)
assert.equal(result.economy,true)
assert.equal(result.dpr,.8)
for(let i=0;i<420;i++)assert.equal(quality(1/60,true,.8,.75,1,true,true),undefined)
for(let i=0;i<20;i++)result=quality(1/60,true,.8,.75,1,true,false)
assert.equal(result.dpr,.9)
console.log('PASS cooldown, single capture, cancellation, priorities, home recognition and quality recovery')
