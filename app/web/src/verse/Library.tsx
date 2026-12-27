import Place from './Place'
import {study} from './study'
import {books,posts} from '../knowledge/catalog'
import {site} from './routes'
import {names} from '../knowledge/music'
export default function Library(){
 return <Place library design={study} title="Between the lines" items={['Books','Writing desk','Drawer','Headphones','Window']}>{(key,choose)=>{
  const b=books.find(item=>item.id===key)
  if(b)return <div key={b.id}><h2>{b.title}</h2><strong>{b.author} · {b.status}</strong>
   {b.cover&&<img width="160" src={site(b.cover)} alt={b.title}/>}
   {[b.review,b.notes,b.favoriteIdea,b.takeaway].map((s,i)=>s&&<section key={i}><h3>{['Review','Margin notes','Favorite idea','Takeaway'][i]}</h3><p>{s}</p></section>)}
   {b.quotations?.map(q=><blockquote key={q}>{q}</blockquote>)}
   <button onClick={()=>choose('Books')}>Back to shelves</button></div>
  if(key==='Headphones')return <><h2>For quiet hours</h2><p>{names} are on repeat.</p><a href="#on-repeat">Put a record on</a></>
  return key==='Window'?<><h2>Window seat</h2><button onClick={()=>choose('Writing desk')}>Back to writing</button></>:key==='Books'?<><h2>Reading log</h2>
   {books.length?books.map(b=><button key={b.id} onClick={()=>choose(b.id)}>{b.title} · {b.author}</button>):<p>No reading notes have been published yet. The books on these shelves are decorative.</p>}
   <button onClick={()=>choose('Writing desk')}>Visit the writing desk</button></>:key==='Drawer'?<>
   <h2>A keepsake</h2><img src={site('personal/11-thumb.webp')} width="210" alt="Gaurav at the VIPS podium"/><p>At the VIPS podium, away from the keyboard.</p><a href={site('achievements/')}>Visit the Memory Wall</a></>:<>
   <h2>Kavyarang</h2><img width="260" src={site('personal/13-thumb.webp')} alt="Creative writing competition"/>
   <p>Gaurav captained Lafzon Ke Legend to victory in the Literature Premier League.</p>
   {posts.filter(p=>['writing','poetry','essay','reflection','kavyarang'].includes(p.kind)).map(p=><div key={p.id}><h3>{p.title}</h3><p>{p.summary}</p></div>)}
   <button onClick={()=>choose('Drawer')}>Look inside the drawer</button></>
 }}</Place>
}
