export const desks=[
 {name:'AnytimeLLM',purpose:'WhatsApp support and ordering for businesses with separate catalogues and policies.',role:'Founder & full-stack AI engineer',part:'Gaurav built and deployed the platform, integrated WhatsApp, designed intent routing, retrieval and human escalation, and onboarded paying customers.',note:'Inventory changes independently of policy text. A structured lookup can return a precise variant, while document retrieval can supply the relevant policy. Both need the correct business context.',proof:'Public FastAPI source registers ingestion, chat and webhook routers. The WhatsApp handler records incoming message IDs before running a reply. The commercial outcome is owner-confirmed.',tests:['Stock check','Policy question','Low confidence','Duplicate delivery']},
 {name:'Zariya',purpose:'A voice-first marketplace for Indian artisans, built at an AWS hackathon.',role:'AI/ML & full-stack contributor',part:'Gaurav worked on speech input and playback, product descriptions and contextual price suggestions across nine Indian languages.',note:'A transcription error can change the item being sold. Listening to the generated listing offers a way to check the wording. The event time limit and service quotas have not been documented.',proof:'The private project documentation and package manifest support the AWS speech and model tooling. Contributions are owner-confirmed. No private code is reproduced.',tests:['Cotton scarf','Clay lamp']},
 {name:'JanConnect',purpose:'Residents report a local problem, prioritize it together and follow its status.',role:'Full-stack contributor',part:'Gaurav developed reporting flows and contributed to photo uploads, geolocation, Supabase authentication, validation and issue tracking.',note:'Location makes reports actionable but can reveal personal information. This exhibit uses a fictional place and never asks the browser for location or photos.',proof:'The private reporting and tracking pages support authenticated reporting and issue tracking. The team built a functional platform. Adoption and deployment figures are unavailable.',tests:['Streetlight','Pothole']},
 {name:'Applied AI',purpose:'An integration exercise for moving example records into a dashboard.',role:'Illustrative engineering lab',part:'Gaurav’s profile confirms an AI transformation internship. This exercise makes no claim about employer tooling or deployed integrations.',note:'A retry can deliver a page twice. Writing by stable record ID makes repeated delivery safe here. A real integration also needs persistent checkpoints and a policy for conflicting updates.',proof:'Original local exercise. No employer data, model calls or third-party services.',tests:['Normal sync','Rate limit','Invalid record']}
]
export type Node=[name:string,detail:string,output:string]
export function run(index:number,test:number,shop:number):Node[]{
 if(index===0){
  const business=['Cedar','Ash'][shop]
  const question=['Is the blue mug in stock?','Can I return a mug?','Can I swap that thing from before?','Is the blue mug in stock?'][test]
  const rows:Node[]=[['WhatsApp','Receive a synthetic message for the selected business.',business+' / msg-42 / '+question],['Message ID','The public handler attempts an early insert to guard against concurrent duplicate processing.',test===3?'msg-42 already seen':'msg-42 accepted']]
  if(test===3)return [...rows,['Stop','Skip a repeated delivery before it creates a second response.','No reply sent']]
  rows.push(['Intent','Choose the source of evidence before composing a reply.',['Catalogue','Policy','Unclear'][test]])
  if(test===2)return [...rows,['Handoff','The request lacks a clear product or action. Escalate instead of guessing.','Human review requested']]
  const fixture=[{stock:4,days:14},{stock:0,days:7}][shop]
  const value=test?fixture.days+' days':fixture.stock+' in stock'
  return [...rows,[test?'Knowledge base':'SQL catalogue',test?'Retrieve the selected business’s policy passage.':'Look up the exact product variant within this business.',business+' / '+value],['Context','Supply scoped evidence to the response step. This browser example formats a template.',question+' → '+value],['Reply','Compare the same request across businesses to see why isolation matters.',test?'Returns are accepted within '+value+'.':fixture.stock?'Yes, there are '+fixture.stock+' blue mugs left.':'The blue mug is sold out.']]
 }
 if(index===1){
  const item=test?'Clay lamp':'Cotton scarf'
  return [['Voice','An artisan describes an item. A typed sample stands in for audio.',test?'मिट्टी का दीया':'सूती दुपट्टा'],['Transcribe','Speech recognition would produce text. Both phrases here are fixed examples.',item],['Listing','Use product details to draft a listing and suggest a price. Sample prices are fictional.',item+' · suggested ₹'+(test?80:450)],['Polly','Text-to-speech can read a listing back to its maker. This preview shows the playback script.',item+' is ready for review.']]
 }
 if(index===2)return [['Sign in','The reporting page checks authentication before displaying the form.','Demo resident'],['Report','Combine an issue description with location and a photo reference.',(test?'Pothole':'Broken light')+' / Sample Lane / demo.jpg'],['Validate','Represent the authenticated reporting workflow without uploading a file.','Report '+(test?'B':'A')+' recorded locally for this trace'],['Community','A neighbour prioritizes the report.','One example upvote'],['Tracking','The resident checks for updates. This status is illustrative.','Awaiting an update']]
 const pages=[[{id:'A',value:2},{id:'B',value:3}],[{id:'B',value:3},{id:'C',value:test===2?null:5}]]
 const seen=new Map<string,number>()
 const log:Node[]=[]
 for(const [page,records] of pages.entries()){
  if(page&&test===1)log.push(['429','Pause this synthetic request and retry the same cursor.','Retry page 2'])
  log.push(['Page '+(page+1),'Read a batch using the current cursor.',records.map(r=>r.id+' = '+(r.value??'missing')).join(' · ')])
  for(const r of records)if(r.value!==null)seen.set(r.id,r.value)
  log.push(['Validate','Reject missing values. Upsert by ID so B is counted once.',Array.from(seen.keys()).join(', ')+(page&&test===2?' · C rejected':'')])
 }
 return [...log,['Dashboard','Sum the valid unique values.',seen.size+' records · total '+[...seen.values()].reduce((a,b)=>a+b,0)]]
}
