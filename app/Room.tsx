import {frameLoop} from './frameLoop'
import {sleepingDog} from './Dog'
import {skyline} from './City'

import {useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

type Props={onFailure:()=>void,onReady:()=>void,lit:boolean,id:number,hover:number,pick:(i:number)=>void,over:(i:number)=>void}
const spots=[[-3.14,.15,1.51],[3.83,.6,-.86],[2.58,.56,.46],[-2.98,.71,-.38],[3.58,.56,1.12]]
const ink=0x161d23,gold=0xcd9550,steel=0x596571
const glow=(color:number)=>new T.MeshBasicMaterial({color})
const ice=glow(0x93ffff),amber=glow(0xffde97)
function texture(draw:(c:CanvasRenderingContext2D)=>void){
 const el=document.createElement('canvas')
 el.width=1024;el.height=512
 draw(el.getContext('2d')!)
 const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
const narrow=[[-1.78,.15,2.68],[2.5,.51,.12],[0,.56,2.64],[-2.31,.71,.13],[1.69,.56,2.67]]
function* build(spots:number[][]){
 const root=new T.Group()
 function group(g:T.Object3D,x=0,y=0,z=0){
 const a=new T.Group();g.add(a);a.position.set(x,y,z);return a
 }
 type Finish=number|T.Material
 const finishes=new Map<number,T.MeshStandardMaterial>()
 function finish(color:number){
   let material=finishes.get(color)
   if(!material){
     material=new T.MeshStandardMaterial({color,roughness:.51,metalness:color===gold||color===steel?.52:.12})
     finishes.set(color,material)
   }
   return material
 }
 const sphere=new T.SphereGeometry(1,32,24)
 const shapes=new Map<string,T.BufferGeometry>()
 function shared(key:string,create:()=>T.BufferGeometry){
   let shape=shapes.get(key)
   if(!shape){
     shape=create()
     shapes.set(key,shape)
   }
   return shape
 }
 function mesh(g:T.Object3D,x:number,y:number,z:number,geo:T.BufferGeometry,m:Finish){
 const a=new T.Mesh(geo,typeof m==='number'?finish(m):m)
 g.add(a);a.position.set(x,y,z);return a
 }
 const box=(g:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,m:Finish,r=0)=>{
   const geometry=shared(['box',w,h,d,r].join(','),()=>
     r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d))
   return mesh(g,x,y,z,geometry,m)
 }
 const disc=(g:T.Object3D,x:number,y:number,z:number,r:number,h:number,m:Finish,base=r)=>mesh(g,x,y,z,shared(['disc',r,base,h].join(','),()=>new T.CylinderGeometry(r,base,h,56)),m)
 const ring=(g:T.Object3D,x:number,y:number,z:number,r:number,t:number,m:Finish)=>mesh(g,x,y,z,shared(['ring',r,t].join(','),()=>new T.TorusGeometry(r,t,12,64)),m)
 function ball(g:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,m:Finish){
 const s=mesh(g,x,y,z,sphere,m);s.scale.set(w,h,d);return s
 }
 const stain=texture(c=>{
 c.scale(2,1);const grad=c.createRadialGradient(256,256,0,256,256,256)
 grad.addColorStop(0,'black');grad.addColorStop(.55,'#000b');grad.addColorStop(1,'#0000')
 c.fillStyle=grad;c.fillRect(0,0,512,512)
 })
 function shadow(x:number,z:number,w:number,d:number,y=.009){
 mesh(root,x,y,z,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:stain,transparent:true,depthWrite:false})).rotation.x=-Math.PI/2
 }
 for(const x of [-8,-4.7,3.6,7])box(root,x,2,-4.7,.16,12,.24,ink)
 for(let i=0;i<12;i++)box(root,0,3.8+i*.21,-4.5,24,.05,.39,ink).rotation.x=.33
 box(root,0,-12.16,-3.85,90,24,.12,glow(0x04080b))
 box(root,0,-.22,-3,22,.34,1,ink)
 yield
 const wood=texture(c=>{
 c.fillStyle='#58362a';c.fillRect(0,0,1024,512)
 for(let i=0;i<4300;i++){
 c.fillStyle=i%2?'#170b0630':'#dfa8701a'
 c.fillRect(Math.random()*1200-200,Math.random()*512,Math.random()*350,.2+Math.random())
 }
 for(let i=1;i<10;i++){c.fillStyle='#120b09';c.fillRect(0,i*52,1024,1)}
 })
 const portrait=spots===narrow
 const edge=portrait?3.85:2.66
 box(root,0,-.14,(edge-3.85)/2,24,.28,edge+3.85,new T.MeshStandardMaterial({map:wood,roughness:.53}),.06)
 const floor=-1.96
 box(root,0,floor-.06,3,30,.12,15,new T.MeshStandardMaterial({map:wood,color:0x79635d,roughness:.77}))
 const leg=portrait?2.63:5.17
 for(const sign of [-1,1]){
   box(root,sign*leg,-1.1,edge-.42,.19,1.72,.44,ink,.03)
   box(root,sign*leg,floor+.07,edge-1,.32,.14,2,ink,.04)
   shadow(sign*leg,edge-.64,1,3,floor+.005)
 }
 function cord(g:T.Object3D,path:number[][],radius:number,color:number){
   const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)))
   mesh(g,0,0,0,new T.TubeGeometry(curve,18,radius,6,false),color)
 }
 for(const s of [0,.08])cord(root,[[-1,-.26,-.6],[-.6,-.87-s,-.53],[1,-1.14-s,-.45],[2.65,-.85,-.2],[3.5,-1.45,.7]],.026,0x070a0e)
 box(root,0,-.286,edge-.035,18,.018,.03,glow(0x49838c))
 const wash=texture(c=>{
   const gradient=c.createLinearGradient(0,0,0,512)
   gradient.addColorStop(0,'#49e2ff00');gradient.addColorStop(.5,'#49e2ff40');gradient.addColorStop(1,'#49e2ff00')
   c.fillStyle=gradient;c.fillRect(0,0,1024,512)
 })
 mesh(root,0,floor+.003,edge-.6,new T.PlaneGeometry(24,4),new T.MeshBasicMaterial({map:wash,transparent:true,depthWrite:false,blending:T.AdditiveBlending})).rotation.x=-Math.PI/2
 yield
 const pc=group(root,portrait?1.69:3.91,floor,edge-.93)
 pc.rotation.y=-.22
 shadow(pc.position.x,pc.position.z,2.35,2.55,floor+.009)
 box(pc,0,.83,0,1,1.64,1.39,0x11171e,.06)
 box(pc,0,.84,.697,.91,1.51,.035,0x05090e,.03)
 const fans=[.48,1.18].map(y=>{
   ring(pc,0,y,.727,.305,.016,glow(0x64c9cf))
   ring(pc,0,y,.726,.329,.009,glow(0x235b68))
   const rotor=group(pc,0,y,.733)
   for(let i=0;i<7;i++){
     const blade=group(rotor)
     blade.rotation.z=i*Math.PI*2/7
     ball(blade,.04,.155,0,.065,.135,.012,0x31535b).rotation.z=-.36
   }
   ball(rotor,0,0,.018,.083,.083,.025,ink)
   return rotor
 })
 // Curled up on a padded bed, chin resting on her front paws.
 const pup=group(root,portrait?-1.14:-3.76,floor,edge-.28)
 if(portrait)pup.scale.setScalar(.98)
 shadow(pup.position.x,pup.position.z,3,1.85,floor+.01)
 ball(pup,0,.12,0,1.18,.145,.74,0x37404a)
 ball(pup,0,.2,0,1.1,.112,.65,0x79534a)
 const fill=new T.PointLight(0xffe0bb,2.2,2.3)
 pup.add(fill)
 fill.position.set(.6,1.32,1.5)
 yield
 const chest=sleepingDog(pup,portrait)
 box(root,portrait?-.15:-.10,.022,.6,portrait?3.16:4.13,.04,2.38,0x13191b,.02)
 function panel(g:T.Object3D,w:number,h:number,z:number,paint:(c:CanvasRenderingContext2D)=>void){
 return mesh(g,0,0,z,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(paint)}))
 }
 yield
 const monitor=group(root),codeMonitor=group(root)
 for(const side of [false,true]){
 const x=portrait?(side?2.32:-.39):(side?1.8:-.98),w=side?1.42:3.82,h=side?2.46:2.12
 const g=group(side?codeMonitor:monitor,x,1.65,portrait?-2.05:-1.35)
 g.rotation.y=side?-.32:.07
 shadow(x,g.position.z+.04,2,1.35)
 box(g,0,-1.59,0,1.19,.1,.83,ink,.045)
 box(g,0,-1,.0,.24,1,.18,steel)
 box(g,0,0,0,w+.16,h+.18,.17,ink,.06)
 box(g,w/2-.09,-h/2-.045,.09,.048,.012,.01,ice)
 panel(g,w,h,.091,c=>{
 c.fillStyle='#051216';c.fillRect(0,0,1024,512)
 c.shadowColor='#2ef5ff';c.shadowBlur=12;c.fillStyle='#8bf6f8'
 if(side){
 c.scale(3,1);c.font='bold 12px monospace'
 const lines=['const projects = [','  "Shaasu Journal",','  "HoloStream",','  "DentalKey",','  "RolexNiMossing",','  "ArchitecturaLink" ',']','','export function explore(id) {','  return projects[id]','}','']
 for(let i=0;i<28;i++){
 c.fillStyle=['#65dfea','#e6ad71','#86becc','#bcdbd7'][i%4]
 c.fillText(String(i+1).padStart(2,'0')+'   '+lines[i%12],18,24+i*15)
 }
 c.fillStyle='#f5c68b';c.font='bold 24px monospace';c.fillText('$ Gallery repo ↗',18,475)
 }else{
 c.font='26px monospace';c.fillText('~/portfolio  $ whoami',80,175)
 c.font='bold 132px monospace';c.fillText('SHAASU_',74,311)
 c.font='22px monospace';c.fillText('FULL-STACK DEVELOPER   /   IT BUSINESS ANALYST',80,370)
 c.font='bold 32px monospace';c.fillStyle='#f5c68b';c.fillText('$ GitHub ↗',80,449)
 }
 c.shadowBlur=0;c.fillStyle='#0004';for(let i=0;i<512;i+=4)c.fillRect(0,i,1024,1)
 })
 }
 yield
 const kb=group(root,spots===narrow?-.4:-.69,.1,1.02);kb.rotation.y=.04
 box(kb,0,0,0,2.54,.11,.94,ink,.05)
 box(kb,0,.055,0,2.43,.01,.85,new T.MeshBasicMaterial({color:0x39717a}))
 const keys=new T.InstancedMesh(new RoundedBoxGeometry(.15,.08,.155,3,.018),finish(0x29353b),68)
 kb.add(keys)
 const placement=new T.Matrix4()
 let slot=0
 for(let i=0;i<5;i++)for(let j=0;j<15;j++){
 if(i===4&&j>4&&j<10)continue
 const space=i===4&&j===4
 if(!space && (i||j)){
   keys.setMatrixAt(slot++,placement.makeTranslation((j-7)*.161,.095,(i-2)*.168))
   continue
 }
 box(kb,space?-.08:(j-7)*.161,.095,(i-2)*.168,space?.95:.15,.08,.155,!i&&!j?gold:0x29353b,.018)
 }
 ball(root,1.07,.12,1,.231,.14,.37,ink);box(root,1.07,.255,.91,.027,.016,.09,ice)
 // Pivoting brass task light

 const fixture=group(root),bulb=glow(0xffde97)
 if(portrait){
   fixture.scale.setScalar(.81)
   fixture.position.set(.58,0,-.14)
 }
 shadow(portrait?-3.16:-4.62,portrait?-.95:-1,1.7,1.3)
 disc(fixture,-4.62,.08,-1,.51,.16,ink)
 for(const [x,y,a] of [[-4.96,.96,.41],[-4.68,2.29,-.88]]){
 box(fixture,x,y,-1,.23,1.8,.18,new T.MeshBasicMaterial({visible:false})).rotation.z=a
 for(const dx of [-.055,.055])disc(fixture,x+dx,y,-1,.032,1.79,gold).rotation.z=a
 }
 disc(fixture,-5.32,1.77,-1,.13,.21,steel).rotation.x=Math.PI/2
 const lamp=group(fixture,-3.98,2.65,-1);lamp.rotation.z=.4
 disc(lamp,0,0,0,.24,.56,ink,.57);disc(lamp,0,-.282,0,.56,.034,gold)
 disc(lamp,0,-.303,0,.52,.02,bulb);ball(lamp,0,-.31,0,.18,.15,.18,bulb)
 // Coffee and paper
 const mug=group(root,portrait?-2.89:-4.63,0,portrait?1.4:.04)
 shadow(mug.position.x,mug.position.z,1.33,1.1)
 const ceramic=new T.MeshStandardMaterial({color:0x505555,roughness:.28,side:T.DoubleSide})
 const profile=[[0,0],[.28,0],[.304,.025],[.35,.634],[.346,.651],[.332,.658],[.318,.65],[.308,.51]]
 mesh(mug,0,0,0,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64),ceramic)
 ring(mug,-.346,.34,0,.181,.044,ceramic)
 ring(mug,0,.65,0,.334,.008,gold).rotation.x=Math.PI/2
 const coffee=texture(c=>{
   c.scale(2,1)
   const liquid=c.createRadialGradient(256,256,0,256,256,256)
   liquid.addColorStop(0,'#1e0a05');liquid.addColorStop(.8,'#451807')
   liquid.addColorStop(.94,'#a2531d');liquid.addColorStop(1,'#f9b960')
   c.fillStyle=liquid;c.fillRect(0,0,512,512)
   for(let i=0;i<95;i++){
     const a=i*2.4,r=216+29*Math.sin(i*35)
     c.fillStyle=i%3?'#e7a056':'#642c0a';c.beginPath()
     c.arc(256+r*Math.cos(a),256+r*Math.sin(a),2+i%6,0,Math.PI*2);c.fill()
   }
   c.beginPath();c.arc(256,256,195,3.6,4.84);c.strokeStyle='#ffd88e';c.lineWidth=8;c.stroke()
 })
 disc(mug,0,.589,0,.316,.012,new T.MeshStandardMaterial({map:coffee,roughness:.22,emissiveMap:coffee,emissive:0x916133}))
 // Soft, curling vapor that disperses as it rises.
 yield
 const vapor=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{time:{value:0}},
   vertexShader:`varying vec2 vUv;
   void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 vUv;
   uniform float time;
   void main(){
     float y=vUv.y, x=vUv.x-.5, opacity=0.;
     for(int i=0;i<3;i++){
       float phase=float(i)*2.1;
       float u=y*8.-time*1.65+phase;
       float center=(float(i)-1.)*.102+(.025+.09*y)*sin(u)+.042*sin(1.7*u+phase)+.1*y;
       float d=(x-center)/(.024+.084*y);
       opacity+=exp(-d*d)*(.31+.15*sin(u*.79+phase));
     }
     opacity*=smoothstep(0.,.11,y)*(1.-smoothstep(.22,1.,y));
     gl_FragColor=vec4(1.,.93,.82,opacity);
   }`
 })
 const steam=mesh(mug,0,1.21,0,new T.PlaneGeometry(1,1.22),vapor)
 yield
 const objects=spots.map(([x,,z],i)=>{
 const g=group(root,x,0,z);
 shadow(x,z,[2.37,3,1.55,1.49,1.75][i],i===0?2.45:1.51)
 return g
 })
 const [book,house,tooth,phone,watch]=objects
 if(portrait)house.scale.setScalar(.83)
 book.rotation.y=.24
 box(book,0,.121,0,1.27,.17,1.62,0xf0dcb3,.04)
 for(const y of [.03,.23])box(book,0,y,0,1.34,.056,1.69,0x193e40,.024)
 box(book,-.63,.13,0,.1,.25,1.67,0x153236,.04)
 box(book,.47,.26,0,.061,.016,1.7,gold)
 const cover=group(book,-.08,.261,-.15);cover.rotation.x=-Math.PI/2
 panel(cover,.89,.445,0,c=>{c.fillStyle='#183739';c.fillRect(0,0,1024,512);c.fillStyle='#ebc78b';c.font='95px Georgia';c.fillText('J O U R N A L',185,280)})
 phone.rotation.y=.29
 box(phone,0,.06,0,.95,.12,.65,steel,.05)
 const handset=group(phone,0,.78,0);handset.rotation.x=-.24
 box(handset,0,0,0,.74,1.42,.12,ink,.06)
 panel(handset,.657,1.31,.064,c=>{
 c.scale(4,1);c.fillStyle='#102535';c.fillRect(0,0,256,512)
 c.font='bold 28px sans-serif';c.fillStyle='white';c.fillText('HoloStream',19,63)
 for(let i=0;i<3;i++){
 c.fillStyle=['#185275','#535289','#21616d'][i];c.fillRect(13,92+135*i,230,122)
 c.fillStyle='white';c.fillText('▶',117,164+i*135);c.font='bold 14px monospace';c.fillText('● LIVE',23,115+i*135);c.font='28px sans-serif'
 }
 })
 disc(tooth,0,.091,0,.48,.18,steel);disc(tooth,0,.183,0,.45,.02,ice)
 for(const n of [-1,1]){
 ball(tooth,n*.152,.54,0,.136,.35,.19,0xe8ffff).rotation.z=-n*.19
 for(const z of [-.105,.105])ball(tooth,n*.124,.805,z,.23,.26,.235,0xe8ffff)
 }
 house.rotation.y=-.37
 box(house,0,.08,0,2.03,.16,1.52,steel,.03)
 for(const i of [0,1]){
 const y=.21+i*.49,x=i?.14:-.11
 box(house,x,y+.21,0,1.38,.43,.85,0x302927)
 box(house,x,y+.21,.43,1.32,.37,.018,amber)
 for(let j=-3;j<=3;j++)box(house,x+j*.22,y+.21,.45,.031,.42,.04,ink)
 box(house,x,y+.21,.48,.4,.44,.12,0xc3b5a5).position.x+=i?.49:-.48
 box(house,x,y+.46,0,1.74,.088,1.23,0xdbddd8)
 }
 watch.rotation.y=-.34
 box(watch,0,.14,0,1.05,.28,.91,ink,.065)
 const face=group(watch,0,.66,0);face.rotation.x=-.56
 box(face,0,0,-.1,.41,1.17,.18,0x382118,.065)
 disc(face,0,0,0,.415,.18,gold).rotation.x=Math.PI/2
 disc(face,0,0,.096,.36,.02,ink).rotation.x=Math.PI/2
 ring(face,0,0,.109,.367,.022,gold)
 for(let j=0;j<12;j++){
 const a=j*Math.PI/6
 box(face,.301*Math.sin(a),.301*Math.cos(a),.12,.021,.066,.013,amber).rotation.z=-a
 }
 for(const a of [-.92,1.03])box(face,-.11*Math.sin(a),.11*Math.cos(a),.14,.018,.25,.018,amber).rotation.z=a
 yield
 const heights=portrait?[.53,1.56,1.33,1.76,.78]:[.53,1.6,1.33,1.8,1.46]
 const markers=spots.map(([x,,z],i)=>{
 const g=group(root,x,heights[i],z)
 // Place the watch marker beside its face, clear of the house behind it.
 if(portrait && i===4)g.position.x+=.72
 ring(g,0,0,0,.078,.009,ice);ball(g,0,0,0,.029,.029,.029,ice);return g
 })
 // Keep each project as an independent event target outside the scenery.
 const hitSphere=new T.SphereGeometry(.21,12,8)
 const hit=new T.MeshBasicMaterial({visible:false})
 const targets=objects.map((object,i)=>{
 const target=new T.Group()
 target.add(object,markers[i])
 const [w,h,d]=[[1.44,.35,1.78],[2.08,1.24,1.55],[.96,1.1,.84],[.9,1.58,.49],[1.05,1.23,.93]][i]
 box(object,0,h/2,0,w,h,d,hit)
 mesh(target,0,0,0,hitSphere,hit).position.copy(markers[i].position)
 return target
 })
 const hits=[...targets,monitor,fixture,codeMonitor]
 return {root,objects,markers,targets,steam,vapor,hits,chest,fans,bulb}
}

type Built=ReturnType<typeof build> extends Generator<unknown,infer Result,unknown>?Result:never

// Yield between scene sections without accumulating nested timer delays.
const pause=()=> (window as Window & {scheduler?:{yield?:()=>Promise<void>}}).scheduler?.yield?.()
 ?? new Promise<void>(resolve=>setTimeout(resolve,0))

function release(scene:T.Scene){
 const materials=new Set<T.Material>()
 const textures=new Set<T.Texture>()
 const geometry=new Set<T.BufferGeometry>()
 scene.traverse(obj=>{
   if(obj instanceof T.InstancedMesh)obj.dispose()
   if(obj instanceof T.Mesh||obj instanceof T.Points||obj instanceof T.LineSegments){
     geometry.add(obj.geometry)
     for(const mat of [obj.material].flat())materials.add(mat)
   }
 })
 for(const mat of materials){
   for(const v of Object.values(mat))if(v instanceof T.Texture)textures.add(v)
   mat.dispose()
 }
 geometry.forEach(g=>g.dispose())
 textures.forEach(t=>t.dispose())
}

function mount(canvas:HTMLCanvasElement,props:()=>Props,portrait:boolean,light:boolean,refresh:{current:()=>void}){
 const scene=new T.Scene()
 const camera=new T.PerspectiveCamera(35,.1,.1,1000)
 const layout=portrait?narrow:spots
 const size={width:1,height:1}
 const pointer=new T.Vector2()
 const ray=new T.Raycaster()
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const lamp=new T.PointLight(0xffac58,29)
 if(portrait)lamp.position.set(-2.41,1.73,-.83)
 else lamp.position.set(-3.69,2.13,-.85)
 const warm=new T.PointLight(0xffbb74,8)
 warm.position.set(3.82,2.4,.69)
 const screen=new T.PointLight(0x31dfff,1.45)
 screen.position.set(-.55,1.45,-.83)
 const rim=new T.DirectionalLight(0x62dcff,1.45)
 rim.position.set(2,4,-6)
 scene.add(lamp,warm,screen,rim,new T.HemisphereLight(0xc8edff,0x604437,1.16))
 const gl=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
 let dpr=Math.min(window.devicePixelRatio,light?1.15:1.6)
 let stopped=false,seconds=0,frames=0,slow=0
 const events=new AbortController()
 const {signal}=events
 function resize(){
   size.width=Math.max(1,canvas.clientWidth)
   size.height=Math.max(1,canvas.clientHeight)
   gl.setDrawingBufferSize(size.width,size.height,dpr)
 }
 resize()
 window.addEventListener('resize',()=>{resize();refresh.current()},{signal})
 const state={frames:0,aim:new T.Vector3(),position:new T.Vector3(),shift:new T.Vector2(),target:new T.Vector3(0,1,0),offset:new T.Vector2(),reduce}

 async function start(){
   const steps=build(layout)
   let model:Built
   while(true){
     await pause()
     if(stopped)return
     const step=steps.next()
     if(step.done){model=step.value;break}
   }
   const {root,objects,markers,targets,steam,vapor,hits,chest,fans,bulb}=model
   scene.add(root,...targets)
   await pause()
   if(stopped)return
   const city=skyline(light)
   scene.add(city.root)
   // Bake static local transforms once. Animated parents still propagate
   // their world transforms to their children, including the dog's breathing.
   const moving=new Set<T.Object3D>([chest,steam,...fans,...markers,...objects])
   scene.traverse(node=>{
     if(!moving.has(node)){
       node.updateMatrix()
       node.matrixAutoUpdate=false
     }
   })
   // Compile with the final light set. Let the browser service input while
   // the driver links programs, then upload textures only for visible objects.
   // Mobile startup tested faster with on-demand compilation.
   if(!light && gl.extensions.has('KHR_parallel_shader_compile')){
     await gl.compileAsync(scene,camera)
   }
   await pause()
   if(stopped)return
   function projectAt(e:MouseEvent){
     const rect=canvas.getBoundingClientRect()
     pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
     ray.setFromCamera(pointer,camera)
     let node:T.Object3D|null=ray.intersectObjects(hits,true)[0]?.object??null
     while(node){
       const index=hits.findIndex(t=>t===node)
       if(index>=0)return index
       node=node.parent
     }
     return -1
   }
   const loop=frameLoop(light,reduce,signal,draw)
   refresh.current=loop.wake
   canvas.addEventListener('webglcontextrestored',loop.wake,{signal})
   let pending:PointerEvent|null=null
   canvas.addEventListener('pointermove',e=>{
     if(e.pointerType==='touch')return
     pending=e
     loop.wake()
   },{signal})
   canvas.addEventListener('pointerleave',()=>{pending=null;props().over(-1)},{signal})
   canvas.addEventListener('click',e=>{
     pending=null
     const index=projectAt(e)
     if(index>=0)props().pick(index)
   },{signal})

   function draw(dt:number,refreshDt:number){
     if(pending){
       const index=projectAt(pending)
       pending=null
       if(index!==props().hover)props().over(index)
     }
     if(light && refreshDt>0 && refreshDt<=.4){
       seconds+=refreshDt
       frames++
       if(seconds>=2){
         slow=frames/seconds<28?slow+1:0
         if(slow>=2 && dpr>.8){
           dpr=Math.max(.8,dpr-.18)
           resize()
           slow=0
         }
         seconds=frames=0
       }
     }
     const {lit,hover,id}=props()
     bulb.color.setHex(lit?0xffde97:0x32383a)
     lamp.intensity=lit?29:0
     screen.intensity=hover===targets.length?4:1.45
     if(!reduce.matches)city.time.value+=Math.min(dt,.08)
     const cam=camera,ratio=size.width/size.height,mobile=size.width<=940 && size.height>size.width
     const k=state.frames===0||state.reduce.matches?1:1-Math.exp(-dt*6)
     const active=id>=0
     state.frames++
     const target=active?state.aim.fromArray(layout[id]):state.aim.set(0,portrait?-.15:.11,0)
     const pos=state.position.copy(target)
     // Fit the portrait desk width at the depth of the mug and house.
     // Also reserve vertical space for the navigation on short screens.
     const halfFov=Math.tan(T.MathUtils.degToRad(cam.fov/2))
     const portraitFit=Math.max(16.5,1.55+3.68/(ratio*halfFov))
     const landscapeFit=Math.max(size.height<=500?15.3:12.65,18/ratio)
     const focusFit=(id===1||id===0?5.4:4.1)*Math.max(1,.89/ratio,mobile?1.8:1)
     const dist=active?focusFit:portrait?portraitFit:landscapeFit
     const angle=active?(id===0?1.08:.48):layout===narrow?.49:.32
     pos.z+=Math.cos(angle)*dist;pos.y+=Math.sin(angle)*dist
     if(!state.reduce.matches&&!mobile){pos.x+=pointer.x*.41;pos.y+=pointer.y*.19}
     cam.position.lerp(pos,k);state.target.lerp(target,k);cam.lookAt(state.target)
     state.offset.lerp(state.shift.set(active&&!mobile?.21:0,active&&mobile?.238:0),k)
     cam.setViewOffset(size.width,size.height,size.width*state.offset.x,size.height*state.offset.y,size.width,size.height)
     const t=vapor.uniforms.time.value
     chest.scale.y=1+.034*Math.sin(t*1.7)
     for(const fan of fans)fan.rotation.z=-t*1.24
     steam.quaternion.copy(cam.quaternion)
     if(!state.reduce.matches)vapor.uniforms.time.value+=Math.min(dt,.08)
     markers.forEach((g,i)=>{
       g.visible=!active;g.quaternion.copy(cam.quaternion)
       g.scale.setScalar(hover===i?1.46:1)
       objects[i].position.y+=((hover===i&&!active?.09:0)-objects[i].position.y)*k
     })

     gl.render(scene,camera)
     if(state.frames===1)props().onReady()
   }
   loop.start()
 }
 const task=start().catch(error=>{
   if(!stopped){console.error(error);props().onFailure()}
 })
 return ()=>{
   stopped=true
   events.abort()
   refresh.current=()=>{}
   void task.finally(()=>{release(scene);gl.dispose()})
 }
}

function mode(){
 return {portrait:innerWidth/innerHeight<.89,light:innerWidth<=700||matchMedia('(pointer: coarse)').matches}
}
export default function Room(props:Props){
 const ref=useRef<HTMLCanvasElement>(null)
 const refresh=useRef<()=>void>(()=>{})
 const current=useRef(props)
 current.current=props
 const [{portrait,light},setMode]=useState(mode)
 useEffect(()=>{
   const handle=()=>setMode(mode())
   window.addEventListener('resize',handle)
   return ()=>window.removeEventListener('resize',handle)
 },[])
 useEffect(()=>mount(ref.current!,()=>current.current,portrait,light,refresh),[portrait,light])
 useEffect(()=>{refresh.current()},[props.id,props.hover,props.lit])
 return <canvas ref={ref} style={{display:'block',width:'100%',height:'100%',cursor:props.hover>=0?'pointer':'default'}}/>
}
