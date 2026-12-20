'use client'
import {useState,useEffect,useRef} from 'react'
import dynamic from 'next/dynamic'
import projects from './projects.json'
const Room=dynamic(()=>import('./Room'),{ssr:false})
const order=[0,3,2,4,1]
const labels=['Journal','House','Tooth','Phone','Watch']
const paths=['M5 3h14v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M3 17h16M15 3v14','M2 9l10-7 10 7v12H2zM8 21V11h8v10','M12 5C3-1 1 7 4 12c1 3 1 9 4 9s1-7 4-7 1 7 4 7 3-6 4-9C23 7 21-1 12 5Z','M6 2h12v20H6zM11 19h2','M8 6l1-5h6l1 5M8 18l1 5h6l1-5M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 8v4l3 1']
const manilaTime = new Intl.DateTimeFormat('en-GB', {
 timeZone:'Asia/Manila', hourCycle:'h23',
 hour:'2-digit', minute:'2-digit', second:'2-digit'
})

function PhilippineClock(){
 const [time,setTime]=useState('')
 useEffect(()=>{
   const tick=()=>setTime(manilaTime.format(new Date()))
   tick()
   const timer=window.setInterval(tick,1000)
   return ()=>window.clearInterval(timer)
 },[])
 return <span className="clock" aria-live="off">
   <time dateTime={time || undefined}>{time || '--:--:--'}</time>{' '}
   <abbr title="Philippine Time">PHT</abbr>
 </span>
}

function Sound(){
 const ref=useRef<AudioContext|null>(null)
 const [on,set]=useState(false)
 useEffect(()=>()=>{ref.current?.close()},[])
 function toggle(){
 if(!ref.current){
 const a=ref.current=new AudioContext(), b=a.createBuffer(1,a.sampleRate*6,a.sampleRate)
 const samples=b.getChannelData(0)
 let last=0
 for(let i=0;i<samples.length;i++) samples[i]=last=.92*last+.024*(Math.random()-.5)
 const src=a.createBufferSource();src.buffer=b;src.loop=true;src.connect(a.destination);src.start()
 }
 if(on)ref.current.suspend();else ref.current.resume()
 set(!on)
 }
 return <button onClick={toggle} aria-pressed={on} className="sound"><span>▂▅▇▃</span> Rain {on?'on':'off'}</button>
}
export default function Page(){
 const [id,set]=useState(-1),[hover,over]=useState(-1),[gpu,enable]=useState<boolean|null>(null)
 const github=useRef<HTMLAnchorElement>(null)
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{enable(!!document.createElement('canvas').getContext('webgl2'))},[])
 useEffect(()=>{if(id>=0)dialog.current?.showModal();else dialog.current?.close()},[id])
 const p=projects[id]
 function pick(i:number){over(-1);if(i===projects.length){github.current?.click();return}set(i)}
 return <main className={p?'view':''}>
 <div className={gpu===false?"world fallback":"world"}>{gpu&&<Room id={id} hover={hover} pick={pick} over={over}/>}</div>
 <div className="shade"/>
 <header><a className="back" href="https://www.thedon.dev/">← Back to Portfolio</a><a className="github" ref={github} href="https://github.com/Shaa-su" target="_blank" rel="noopener noreferrer" onFocus={()=>over(projects.length)} onBlur={()=>over(-1)}>GitHub profile ↗</a><PhilippineClock/><Sound/></header>
 <footer><p>{hover===projects.length?'$ open github.com/Shaa-su ↗':hover<0?'Select a project to explore':labels[hover]+'  /  '+projects[hover].title}</p>
 <nav aria-label="Projects">{order.map(i=><button key={i} onMouseEnter={()=>over(i)} onMouseLeave={()=>over(-1)} onClick={()=>pick(i)} className={hover===i?'active':''} aria-label={projects[i].title}><svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d={paths[i]}/></svg><span>{projects[i].title}</span></button>)}</nav></footer>
 <dialog aria-labelledby="title" ref={dialog} onCancel={()=>pick(-1)} onClick={e=>{if(e.target===dialog.current)pick(-1)}}>
 {p&&<article><div className="row"><small>PROJECT 0{order.indexOf(id)+1} / 05</small><button onClick={()=>pick(-1)} aria-label="Close">×</button></div>
 <h1 id="title">{p.title}</h1><p>{p.description}</p><aside>{p.tags.join(' · ')}</aside>
 <div className="row">{p.url?<a href={p.url} target="_blank" rel="noreferrer">View repository ↗</a>:<small>In progress</small>}
 <button onClick={()=>pick(order[(order.indexOf(id)+1)%5])}>Next →</button></div></article>}
 </dialog></main>
}

