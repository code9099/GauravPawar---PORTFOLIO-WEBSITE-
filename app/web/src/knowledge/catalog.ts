import archive from './archive.json'
import titles from './books.json'
import writing from './posts.json'
import {profile} from '../data/profile'
import {projects} from '../data/works'
import {architecture} from '../data/architecture'
import {site} from '../verse/routes'

export const categories=['Engineering and AI','Hackathons','Entrepreneurship','Literature and creative writing','Leadership','Professional development','Certifications','Personal milestones']
export interface Publication{id:string;approved:boolean;verified:boolean;source:string}
export interface Book extends Publication{
  title:string;author:string;genre:string;status:'Completed'|'Currently reading'|'Want to read'
  cover?:string;started?:string;finished?:string;rating?:number;review?:string;favorite:boolean
  quotations?:string[];favoriteIdea?:string;takeaway?:string;notes?:string
}
export interface Achievement extends Publication{
  title:string;event:string;classification:string|null;category:string;project?:string;summary:string
  contribution?:string;learned?:string;organizer?:string;date?:string;post?:string;media?:string;writing?:string
}
type Post=Publication&{title:string;summary:string;topics:string[];kind:'post'|'poetry'|'essay'|'reflection'|'kavyarang'|'writing'|'opinion'|'leadership'}
const published=(r:Publication)=>r.approved&&r.verified&&!!r.source
export const milestones=(archive as Achievement[]).filter(published)
export const books=(titles as Book[]).filter(published)
export const posts=(writing as Post[]).filter(published)
export const caseURL=(slug:string)=>site('work/#work/'+slug)
export type Fact=Publication&{text:string;label:string;href:string;terms:string[];subject:string}
function fact(id:string,keys:string,text:string,label:string,href:string,source:string,subject=id):Fact{
  return {id,subject,text,label,href,source,terms:keys.toLowerCase().split('|'),approved:true,verified:true}
}
const founder=milestones.find(a=>a.id==='founder')
const projectFacts=projects.flatMap(p=>{
  const keys:Record<string,string>={anytimellm:'anytime|anytimellm|whatsapp|saas|founder|startup',zariya:'zariya|artisan|marketplace|multilingual',janconnect:'janconnect|jan connect|civic|infrastructure'}
  const intros:Record<string,string>={anytimellm:'I built a multi-tenant WhatsApp platform that answers product questions, processes orders and brings in a person when confidence drops.',zariya:'Zariya is our team’s voice-first marketplace for artisans, built for an AWS hackathon. I worked on speech recognition, playback, listing descriptions and pricing suggestions across nine Indian languages.',janconnect:'JanConnect helps residents report and track local issues. I worked on photo uploads, geolocation, authentication, validation and community prioritization.'}
  const a=architecture[p.slug]
  const add=(suffix:string,terms:string,text:string)=>fact(p.slug+suffix,terms,text,p.title,caseURL(p.slug),'Approved '+p.title+' case study',p.slug)
  return [add('',keys[p.slug],intros[p.slug]),add('-stack','stack|tools|technologies|tech|frameworks',p.title+' uses '+a.stack+'.'),
   add('-design','architecture|how does|how did|pipeline|works|how it|design|built',a.steps.map(s=>s[1].split('. ')[0].replace(/\.$/,'')+'.').join(' '))]
})
export const facts:Fact[]=[
 fact('about','who are you|about yourself|introduce|about gaurav|what do you do|who is gaurav|yourself|who is this|your name', 'I’m '+profile.name+', an AI engineer and software developer. '+profile.intro,'Portfolio',site(),'Public profile'),
 fact('school','college|university|degree|study|studied|education|school|studying|vips|ggsipu',profile.degree+' at '+profile.school+' is the education listed in my profile.','Journey',site('#resume'),'Public education entry'),
 fact('job','job|intern|internship|work experience|work history|experience|employer|career|how long','I have '+profile.experienceSummary.replace(/^Around /,'around ').replace(/\.$/,'')+'. I’m currently an AI intern at '+profile.organization+'. My background also includes TeslaLab AI, AnytimeLLM, freelancing and open-source activity on GitHub.','Professional experience',site('review/#r-experience'),'Owner-reported career duration and public experience'),
 ...profile.experience.filter(e=>e.id!=='anytimellm').map(e=>fact('experience-'+e.id, ({
   dpu:'dpu|dy patil|d y patil|admissions',teslalab:'teslalab|tesla lab|tesla labs|teslalab ai',
   freelance:'freelance|freelancing',github:'open source|github contributions|github activity',
   rocketchat:'rocket chat|rocketchat|rocket chat io',oppia:'oppia'
 } as Record<string,string>)[e.id]??e.organization, e.organization+' — '+e.role+(e.period?' ('+e.period+')':'')+'. '+e.summary,'Professional experience',site('review/#r-experience'),e.href??'Owner-reported experience',e.id)),
 fact('contact','reach|email|contact|linkedin|github|connect with|get in touch','You can reach me at '+profile.email+'. My GitHub and LinkedIn links are on the contact page.','Get in touch',site('#contact'),'Public contact details'),
 fact('photo-essay','photos|photographs|photo album|memories|childhood|mountains|creative writing|public speaking','My Memory Wall collects personal memories from childhood, hackathons, Kavyarang, public speaking and the mountains.','Memory Wall',site('achievements/'),'Owner photo mapping'),
 fact('projects','work on|projects|portfolio|your work|built|flagship|what have you made','I founded AnytimeLLM for WhatsApp customer service. I also contributed to Zariya, a voice-first marketplace, and JanConnect, a civic reporting platform.','Workshop',site('work/'),'Approved project roles'),
 fact('skills','skills|stack|programming|languages|technologies|expertise|tools|coding|python|react','I work across Python, FastAPI, TypeScript, React and PostgreSQL. My AI work includes retrieval, language model orchestration and speech interfaces.','Workshop',site('work/'),'Approved project stacks'),
 ...projectFacts,
 fact('retrieval','rag|retrieval|escalation|escalate|sql|orchestration|confidence|handoff|human|tenant|security','I classify intent first. Stock checks go to SQL and policy questions use retrieved knowledge-base passages. The context is scoped to the business. Low confidence triggers human escalation.','Routing diagram',caseURL('anytimellm'),'Approved implementation notes','anytimellm'),
 ...(founder?[fact('business','business|results|paying|revenue|customers|pricing|sales|deployed|commercial',founder.contribution!,'Founder story',site('achievements/#founder'),founder.source,'anytimellm')]:[]),
 ...milestones.map(m=>fact(m.id,m.id==='bhashini'?'bhashini|top 15':m.id==='healthtech'?'healthtech|health tech|top 3':'entrepreneurship|founded',m.summary,m.event,site('achievements/#'+m.id),m.source,m.project??m.id)),
 ...books.map(b=>fact(b.id,b.title+'|books|read|reading|library',b.title+' by '+b.author+' — '+b.status+'. '+(b.notes||b.review||''),b.title,site('library/#'+b.id),b.source)),
 ...posts.map(p=>fact(p.id,[p.title,...p.topics].join('|'),p.summary,p.title,p.kind==='writing'?site('library/#'+p.id):p.source,p.source))
].filter(published)
