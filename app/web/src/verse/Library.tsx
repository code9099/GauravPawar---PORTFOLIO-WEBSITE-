import {useEffect,useRef,useState} from 'react'
import {books,posts,type Book} from '../knowledge/catalog'
import {useStore} from '../store'
import Studio from './Studio'
import {site} from './routes'
// An empty prop is deliberately outside the reading-history collection.
const log:Book={id:'log',title:'Reading log',author:'Gaurav Pawar',genre:'Notebook',status:'Want to read',favorite:false,approved:false,verified:false,source:'',notes:'A blank page for the first reading notes.'}
function Page({book,close}:{book:Book;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{ref.current?.showModal()},[])
 return <dialog ref={ref} className="story" aria-labelledby="book-title" onClose={close}>
 <button onClick={()=>ref.current?.close()} aria-label="Close book">×</button>
 <small>{book===log?'Blank notebook':book.genre+' · '+book.status}</small>
 <h2 id="book-title">{book.title}</h2><strong>{book.author}</strong>
 {book.cover&&<img alt="" src={site(book.cover)}/>}
 <p>{[book.started,book.finished,book.rating&&book.rating+' / 5'].filter(Boolean).join(' · ')}</p>
 {[book.review,book.favoriteIdea,book.takeaway,book.notes].map((t,i)=>t&&<p key={i}>{t}</p>)}
 <small>{book.source}</small></dialog>
}
export default function Library(){
 const still=useStore(s=>s.still)
 const [filter,setFilter]=useState('All'),[genre,setGenre]=useState('All genres')
 const [id,select]=useState(location.hash.slice(1))
 const [ready,show]=useState(false)
 const book=id==='log'?log:books.find(b=>b.id===id)
 const list=books.filter(b=>(filter==='All'||b.status===filter||filter==='Favorites'&&b.favorite)&&(genre==='All genres'||b.genre===genre))
 useEffect(()=>{
  const sync=()=>select(location.hash.slice(1))
  window.addEventListener('hashchange',sync)
  return ()=>window.removeEventListener('hashchange',sync)
 },[])
 useEffect(()=>{
  const timer=setTimeout(()=>show(!!book),book&&!still?610:0)
  return ()=>clearTimeout(timer)
 },[book,still])
 function choose(key:string){
   if(key===id){show(true);return}
   location.hash=key
 }
 return <main className="reading">
  <Studio place="library" selected={book?.id} choose={choose} list={book&&!list.slice(0,6).includes(book)?[book,...list]:list.length?list:[log]}/>
  <section><h1>The Reading <em>Room.</em></h1>
   <p>Not everything I learn comes from a screen.</p>
   <div className="filters">
   <select aria-label="Reading status" value={filter} onChange={e=>setFilter(e.target.value)}>
    {['All','Completed','Currently reading','Want to read','Favorites'].map(v=><option key={v} value={v}>{v==='All'?'All books':v}</option>)}
   </select>
   <select aria-label="Genre" value={genre} onChange={e=>setGenre(e.target.value)}>
    {['All genres',...new Set(books.map(b=>b.genre))].map(v=><option key={v}>{v}</option>)}
   </select></div>
   <div className="shelfList">{list.map(b=><button key={b.id} onClick={()=>choose(b.id)}>{b.title} · {b.author} ↗</button>)}
    {!list.length&&<span>{books.length?'No matches on this shelf.':'The first reading notes are still to come.'}</span>}
    {!list.length&&<button onClick={()=>choose('log')}>Open the empty reading log ↗</button>}
   </div>
   {posts.filter(p=>p.kind==='writing').map(p=><details key={p.id} id={p.id} open={id===p.id}><summary>{p.title}</summary>{p.summary}</details>)}
  </section>
  {book&&ready&&<Page book={book} close={()=>{history.replaceState(null,'',location.pathname);select('');show(false)}}/>}
 </main>
}
