import * as T from 'three'
import {useEffect,useMemo} from 'react'
import {useFrame,useThree} from '@react-three/fiber'

function skyline(light:boolean){
  // Stable seed keeps the same landmarks when the viewport changes.
  let seed=319
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const root=new T.Group()
  const time={value:0}
  const blocks:number[][]=[], lights:number[]=[]
  function tower(x:number,y:number,z:number,w:number,d:number){
    blocks.push([x,(y-30)/2,z,w,y+30,d])
    const h=.12+rand()*.42
    blocks.push([x,y+h/2,z,w*.63,h,d*.7])
    if(rand()<.46){
      const mast=.32+rand()*1.2
      blocks.push([x,y+h+mast/2,z,.036,mast,.036])
      lights.push(x,y+h+mast,z)
    }
  }
  for(let layer=0;layer<5;layer++){
    const depth=[8,12,18,26,37][layer]
    const width=14+depth
    for(let x=-width;x<width;){
      const w=1+rand()*2.1
      const y=(rand()-.56)*(5+layer*1.6)-1.9
      tower(x,y,-depth-rand()*1.6,w,1.6+rand())
      x+=w+.38+rand()*(layer===0?2.6:.9)
    }
  }
  tower(-6.35,2.55,-7.25,1.76,1.78)
  tower(6.3,1.6,-8.1,2.35,2.3)
  tower(3.25,2.9,-14,1.75,1.7)
  tower(-2.6,1.89,-12,1.4,1.6)
  const buildings=new T.InstancedMesh(new T.BoxGeometry(),new T.ShaderMaterial({
    vertexShader:`
      varying vec3 world;
      varying vec3 face;
      varying vec3 building;
      void main(){
        building=instanceMatrix[3].xyz;
        world=(instanceMatrix*vec4(position,1.)).xyz;
        face=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;
      varying vec3 face;
      varying vec3 building;
      float hash(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        float style=hash(building.xz);
        float x=abs(face.x)>.5?world.z:world.x;
        vec2 uv=vec2(x*(5.+floor(style*6.)),world.y*(4.6+style*2.))+building.xy;
        vec2 cell=floor(uv);
        vec2 f=abs(fract(uv)-.5);
        float row=hash(vec2(cell.y,building.x));
        float room=hash(cell+building.xz);
        float mask=1.-smoothstep(.28,.42,max(f.x,f.y*1.46));
        float glow=exp(-6.*dot(f,f));
        vec3 tint=mix(vec3(.20,.76,.83),vec3(1.,.68,.38),step(.72,hash(cell+13.)));
        float lit=step(.95-.22*row,room)*(.28+.65*row);
        vec3 col=vec3(.013,.042,.059)+vec3(.02,.053,.057)*style;
        col+=vec3(.012,.031,.037)*step(.42,f.x);
        col+=tint*(.054*room+lit)*(mask*.54+glow*.36);
        col*=1.-.52*abs(face.x);
        if(abs(face.y)>.5)col=vec3(.045,.115,.13);
        float haze=smoothstep(5.,41.,-world.z);
        float mist=exp(-.085*abs(world.y+3.));
        vec3 fog=vec3(.024,.128,.173)+vec3(.035,.213,.21)*mist;
        col=mix(col,fog,clamp(haze*.98+mist*.12,0.,1.));
        gl_FragColor=vec4(col,1.);
      }`
  }),blocks.length)
  const matrix=new T.Matrix4()
  blocks.forEach(([x,y,z,w,h,d],i)=>buildings.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z)))
  root.add(buildings)
  const sky=new T.Mesh(new T.PlaneGeometry(180,130),new T.ShaderMaterial({
    vertexShader:`varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){
      float mist=exp(-.088*abs(p.y+3.));
      float cloud=.91+.06*sin(p.x*.58+p.y*.4)+.03*cos(p.x*.44-p.y);
      gl_FragColor=vec4((vec3(.024,.128,.173)+vec3(.035,.213,.21)*mist)*cloud,1.);
    }`
  }))
  sky.position.z=-48
  root.add(sky)
  const dots=new T.BufferGeometry()
  dots.setAttribute('position',new T.Float32BufferAttribute(lights,3))
  root.add(new T.Points(dots,new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,
    vertexShader:`uniform float time;varying float power;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      power=.22+.78*pow(.5+.5*sin(time*2.4+position.x),4.);
      gl_PointSize=clamp(190./-p.z,4.,14.);
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`varying float power;void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(1.,.17,.08,power*(exp(-21.*r*r)*.48+1.-smoothstep(.05,.16,r)));
    }`
  })))
  // One batch of falling streaks, with no per-frame CPU particle updates.
  const rain=new T.BufferGeometry(), streaks=[]
  for(let i=0;i<(light?460:1650);i++){
    const x=rand()*32-16,y=rand()*16,z=-5.1-rand()*2.2
    streaks.push(x,y,z,0,x,y,z,1)
  }
  rain.setAttribute('position',new T.Float32BufferAttribute(streaks,4))
  const drops=new T.LineSegments(rain,new T.RawShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time},
    vertexShader:`precision highp float;
    uniform mat4 projectionMatrix,modelViewMatrix;
    uniform float time;
    attribute vec4 position;
    varying float alpha;
    void main(){
      float speed=fract(position.z*8.);
      float y=mod(position.y-time*(4.+speed*5.),16.)-9.;
      float tail=position.w*(.11+.32*speed);
      alpha=(.04+.16*speed)*(1.-position.w);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x+.06*y+.06*tail,y+tail,position.z,1.);
    }`,
    fragmentShader:`precision mediump float;varying float alpha;
    void main(){gl_FragColor=vec4(.66,.89,.96,alpha);}`
  }))
  drops.frustumCulled=false
  root.add(drops)
  // Beads on the pane stay in place as rain passes behind them.
  const glass=document.createElement('canvas')
  glass.width=light?768:1536;glass.height=glass.width/2
  const c=glass.getContext('2d')!
  c.scale(glass.width/1536,glass.width/1536)
  for(let i=0;i<6700;i++){
    const x=rand()*1536,y=rand()*768,r=.35+2.25*rand()**4
    c.fillStyle='#00141988';c.beginPath();c.ellipse(x,y,r,r*1.4,0,0,7);c.fill()
    c.fillStyle='#b7f6ff66';c.fillRect(x-r*.54,y+r*.51,r,r*.54)
    if(i%38===0){
      c.strokeStyle='#8bdce826';c.beginPath();c.moveTo(x,y)
      c.bezierCurveTo(x+4,y-25,x-4,y-35,x+2,y-80*rand());c.stroke()
    }
  }
  const pane=new T.CanvasTexture(glass)
  pane.colorSpace=T.SRGBColorSpace
  const windowPane=new T.Mesh(new T.PlaneGeometry(28,14),new T.MeshBasicMaterial({map:pane,transparent:true,depthWrite:false}))
  windowPane.position.z=-4.94
  windowPane.renderOrder=2
  root.add(windowPane)
  return {root,time,pane}
}

export default function City(){
  const light=useThree(s=>s.size.width<=700 || matchMedia("(pointer: coarse)").matches)
  const setDpr=useThree(s=>s.setDpr)
  const sample=useMemo(()=>({seconds:0,frames:0,slow:0}),[])
  useEffect(()=>{
    setDpr(Math.min(window.devicePixelRatio,light?1.15:1.6))
    sample.seconds=sample.frames=sample.slow=0
  },[light,setDpr,sample])
  useFrame(({viewport},dt)=>{
    if(!light || dt>.4 || document.hidden)return
    sample.seconds+=dt
    sample.frames++
    if(sample.seconds<2)return
    sample.slow=sample.frames/sample.seconds<28?sample.slow+1:0
    if(sample.slow>=2 && viewport.dpr>.8){
      setDpr(Math.max(.8,viewport.dpr-.18))
      sample.slow=0
    }
    sample.frames=sample.seconds=0
  })
  const city=useMemo(()=>skyline(light),[light])
  const reduced=useMemo(()=>matchMedia('(prefers-reduced-motion: reduce)'),[])
  useFrame((_,dt)=>{if(!reduced.matches)city.time.value+=Math.min(dt,.08)})
  useEffect(()=>()=> {
    city.root.children.forEach(item=>{
      if(item instanceof T.Mesh||item instanceof T.Points||item instanceof T.LineSegments){
        if(item instanceof T.InstancedMesh)item.dispose()
        item.geometry.dispose()
        item.material.dispose()
      }
    })
    city.pane.dispose()
  },[city])
  return <primitive object={city.root}/>
}

