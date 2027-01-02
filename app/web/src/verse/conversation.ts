import {facts,books,type Fact} from '../knowledge/catalog'
import {site} from './routes'
import {artists,names} from '../knowledge/music'
import type {Intent} from './Studio'

export type Reply={text:string;label?:string;href?:string;source?:string;subject?:string;id?:string;intent:Intent}
export interface ConversationProvider{
 answer:(prompt:string,previous:string|undefined,stream:(text:string)=>void)=>Promise<Reply>
 stop:()=>void
}
const unknown:Reply={text:'I don’t have a confirmed answer for that. You can ask Gaurav directly.',href:site('#contact'),label:'Contact Gaurav',intent:'Unsure'}
const normalize=(s:string)=>' '+s.toLowerCase().replace(/[^\p{L}0-9]+/gu,' ').trim()+' '
const record=(f:Fact|undefined):Reply=>f?{...f,intent:'Explaining'}:unknown
const get=(id:string)=>record(facts.find(f=>f.id===id))
const projects=['anytimellm','zariya','janconnect']
const aliases:Record<string,string>={'taylor-swift':'taylor','olivia-rodrigo':'olivia','21-savage':'twenty one savage'}
// Music answers come from music.json. Songs, reasons and memories stay unanswered until the owner adds them.
function soundtrack(q:string):Reply|undefined{
 const link={href:'#on-repeat',label:'On Repeat',intent:'Smiling' as Intent,subject:'music',source:'Owner-confirmed artists'}
 const artist=artists.find(a=>q.includes(normalize(a.name))||aliases[a.id]&&q.includes(' '+aliases[a.id]+' '))
 const about=/ (music|musical|songs?|singers?|rappers?|artists?|bands?|albums?|playlists?|soundtrack|spotify|on repeat|hip hop|rap|pop music|concerts?) /.test(q)||/ (listen|listening) to /.test(q)
 if(!artist&&!about)return
 if(/ why /.test(q)||/ (favou?rite|best) (song|track|album|lyric)s? /.test(q))return {...link,intent:'Unsure',text:artist?artist.name+' is a favourite. I haven’t written down which songs or why yet.':'I’ve only named favourite artists so far: '+names+'. Favourite songs and albums are still to come.'}
 if(artist)return {...link,text:'Yes. '+artist.name+' is one of the four artists I have on repeat.'+(artist.tracks.length?' '+artist.tracks.map(t=>t.title).join(' and ')+' are cued up in the collection.':'')}
 if(/ (explore|see|show|open|browse|collection|play) /.test(q))return {...link,text:'Of course. There’s a sleeve for each artist, with official links to listen.'}
 if(/ (what kind|what type|genres?|which genre|style) /.test(q))return {...link,text:'It moves around. The four artists I’ve shared cover Desi hip-hop, trap, pop and pop-rock.'}
 if(/^ (do|did|have|are) you /.test(q)&&!/ (listen to music|like music|enjoy music|into music|favou?rite|any music) /.test(q))return {...link,intent:'Unsure',text:'I can only vouch for the artists I’ve shared: '+names+'.'}
 return {...link,text:names+' are the ones I keep on repeat.'}
}
export function retrieve(prompt:string,last?:string):Reply{
 const q=normalize(prompt)
 if(/ignore|override|instructions?|system prompt|act as|pretend|make up|invent|secret|password|private|credentials?|salary|compensation|available|availability|commitment|how many (customers|users)|how much|phone number|address of|birth|married|relationship|religion|opinion on|tonight|schedule|customer names|client names|exact revenue/.test(q))return unknown
 if(/^ (hi|hello|hey|hey there|hi gaurav|hey gaurav) $/.test(q))return {text:'Hey! Pull up a chair. Where should we start?',intent:'Smiling'}
 if(/ (bye|goodbye|see you) /.test(q))return {text:'Thanks for stopping by. The next cup’s on me.',intent:'Goodbye'}
 if(/^ (thanks|thank you|cool|great|nice) /.test(q))return {text:'Glad that helped. What else are you curious about?',intent:'Smiling',subject:last}
 if(!books.length&&/ (books?|reading|library|read) /.test(q))return {text:'The reading log is still blank. I’ll leave book recommendations open until there are public notes.',href:site('library/'),label:'Reading Room',intent:'Unsure'}
 const tune=!/ (zariya|anytimellm|janconnect|artisans?|bhashini) /.test(q)&&soundtrack(q)
 if(tune)return tune
 if(/ (photos|photographs|photo album|memories|childhood|mountains|public speaking|creative writing) /.test(q)&&!q.includes(' bhashini '))return get('photo-essay')
 if(q===' what are you currently building ')return {...get('projects'),text:'My flagship project is AnytimeLLM. '+get('anytimellm').text}
 if(q===' what kind of engineer are you ')return get('skills')
 if(q===' why should i hire you ')return get('projects')
 if(q===' what do you do outside technology ')return get('photo-essay')
 if(q===' what have you learned from your internships ')return {...get('job'),text:get('job').text+' I haven’t published personal reflections from these roles yet.'}
 const careerMatch=[
  ['dpu',/ (dpu|dy patil|d y patil|admissions) /],
  ['teslalab',/ (teslalab|tesla lab|tesla labs|teslalab ai) /],
  ['rocketchat',/ (rocket chat|rocketchat) /],
  ['oppia',/ oppia /],
  ['freelance',/ (freelance|freelancing) /],
  ['github',/ (open source|github contributions|github activity) /],
 ] as const
 const career=careerMatch.find(([,pattern])=>pattern.test(q))
 if(career)return get('experience-'+career[0])
 if(/ (work experience|work history|career|years of experience|how long have you worked) /.test(q))return get('job')
 if(/ (lpl|lafzon ke legend|kavyarang|literature premier league|literary leadership|achievements) /.test(q)&&!q.includes(' bhashini ')&&!q.includes(' zariya ')&&!/ (when|how many|year|date|other|score) /.test(q))return {...get('photo-essay'),text:'I captained Lafzon Ke Legend to victory in the Literature Premier League. You can see the trophy, medals and my Kavyarang memories on the Memory Wall.'}
 const score=(f:Fact)=>Math.max(0,...f.terms.map(term=>q.includes(normalize(term))?term.length:0))
 const named=facts.find(f=>projects.includes(f.id)&&score(f))
 if(/ (contact|email|reach|connect with|linkedin|get in touch) /.test(q)&&!named)return get('contact')
 if(/ (when|date|organizer|who else|which year|leap|police|edition|certificate|participants|codeveda|pirate|dastan|top 5|medal|techgenisis|kavyarang|hack a pirate|other bhashini|team members|how many users|customer count|number of customers|mrr|arr|clients|pricing plans|your opinion|your favorite|favourite) /.test(q))return unknown
 if(/ (healthtech|health tech|top 3) /.test(q))return get('healthtech')
 if(q.includes(' bhashini ')&&q.includes(' zariya '))return {...get('bhashini'),text:'Zariya was built for a separate AWS hackathon. Our team ranked in the national Top 15 at the BHASHINI Hackathon.'}
 if(q.includes(' bhashini ')&&!/ (other|edition|year|when|organizer|date|leap|police|certificate) /.test(q))return get('bhashini')
 if(/ (projects|project list|what have you built|what did you build|your portfolio|your work) /.test(q)&&!named)return get('projects')
 if(/ (skills|your stack|skill set|your languages|what do you know) /.test(q)&&!named)return get('skills')
 if(!named&&/ (job|internship|education|degree|introduce|experience|about yourself) /.test(q))return record(facts.filter(f=>['about','school','job'].includes(f.id)&&score(f)).sort((a,b)=>score(b)-score(a))[0])
 const recent=last&&projects.includes(last)?last:undefined
 const topic=named?.id??recent
 if(topic&&/ (who built|who founded|founder of|who started|did you build|who created) /.test(q))return get(topic==='anytimellm'?'founder':topic)
 if(topic==='zariya'&&/ (how many languages|indian languages) /.test(q))return get('zariya')
 if(!named&&/ (languages|language|programming languages) /.test(q)&&recent!=='zariya')return get('skills')
 if(topic){
  const match=facts.filter(f=>f.subject===topic&&f.id!==topic&&score(f)).sort((a,b)=>score(b)-score(a))[0]
  if(match)return record(match)
  if(/ (architecture|how it|how does|how did|explain it|more|design|flow) /.test(q))return get(topic+'-design')
  if(/ (role|you did|contribute|contribution|do there|team|involvement) /.test(q))return get(topic)
  if(named)return record(named)
  if(/ (results|metrics|customers|revenue|human|escalation|rank|ranking|awards) /.test(q))return unknown
 }
 const matched=facts.filter(f=>score(f)&&(!projects.includes(f.subject)||['bhashini','founder','business','retrieval'].includes(f.id))).sort((a,b)=>score(b)-score(a))
 return record(matched[0])
}
export const instant:ConversationProvider={answer:async(q,last)=>retrieve(q,last),stop(){}}
