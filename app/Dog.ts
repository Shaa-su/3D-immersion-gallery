import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type XYZ=[number,number,number]
const V=(p:XYZ)=>new T.Vector3(...p)
const ivory=0xffefd8, black=0x1a1b23

export function sleepingDog(bed:T.Group,compact:boolean){
  // Batch the static coat separately from the rib cage so breathing is inexpensive.
  const ribs=new T.Group()
  ribs.position.set(-.21,.53,-.09)
  bed.add(ribs)
  let seed=215
  const random=()=> (seed=Math.imul(seed,16807)>>>0)/4294967296
  const pieces:T.BufferGeometry[]=[]
  const normals:number[]=[],fringe:number[]=[],shades:number[]=[]
  let transform=new T.Matrix4()
  function add(g:T.BufferGeometry,color:number){
    g.applyMatrix4(transform)
    // Keep indices through the merge so adjacent triangles share GPU vertices.
    g.deleteAttribute('uv')
    if(g.hasAttribute("color")){pieces.push(g);return}
    const rgb=new T.Color(color)
    const colors=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    pieces.push(g)
  }
  // Fine tapered locks with shaded roots. The points follow the direction of growth.
  const side=new T.Vector3(),tip=new T.Vector3(),direction=new T.Vector3()
  const point=new T.Vector3(),tint=new T.Color()
  function vertex(p:T.Vector3,shade:number){
    p.applyMatrix4(transform)
    normals.push(direction.x,direction.y,direction.z)
    fringe.push(p.x,p.y,p.z)
    shades.push(tint.r*shade,tint.g*shade,tint.b*shade)
  }
  function lock(root:T.Vector3,normal:T.Vector3,flow:T.Vector3,len:number,width:number,color:number){
    side.crossVectors(normal,flow).normalize().multiplyScalar(width)
    tip.copy(root).addScaledVector(flow,len).addScaledVector(normal,len*.34)
    tint.setHex(color).multiplyScalar(.83+random()*.31)
    direction.copy(normal).transformDirection(transform)
    vertex(point.copy(root).add(side),.81)
    vertex(point.copy(root).sub(side),.91)
    vertex(tip,1.09)
  }
  function oval(center:XYZ,radii:XYZ,color:number,tilt=0,count=0,length=.046){
    const origin=V(center),scale=V(radii)
    const rotation=new T.Matrix4().makeRotationZ(tilt)
    const detail=count?20:12
    add(new T.SphereGeometry(1,detail,detail*2/3).scale(...radii).applyMatrix4(rotation).translate(...center),color)
    for(let i=0;i<count*(compact?.6:1);i++){
      const y=random()*2-1,a=random()*Math.PI*2,r=Math.sqrt(1-y*y)
      const v=new T.Vector3(r*Math.cos(a),y,r*Math.sin(a))
      const n=v.clone().divide(scale).normalize().applyMatrix4(rotation)
      const root=v.multiply(scale).applyMatrix4(rotation).add(origin).addScaledVector(n,-.003)
      const flow=new T.Vector3(n.x*.58+random()*.4-.2,-.86,n.z*.24).normalize()
      lock(root,n,flow,length*(.45+random()*.75),.006+random()*.009,color)
    }
  }
  function stroke(path:XYZ[],width:number,color:number){
    add(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(V)),12,width,6,false),color)
  }
  function finish(parent:T.Group){
    const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,roughness:.88}))
    parent.add(mesh)
    for(const piece of pieces)piece.dispose()
    pieces.length=0
    const fuzz=new T.BufferGeometry()
    fuzz.setAttribute('position',new T.Float32BufferAttribute(fringe,3))
    fuzz.setAttribute('color',new T.Float32BufferAttribute(shades,3))
    fuzz.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    parent.add(new T.Mesh(fuzz,new T.MeshLambertMaterial({vertexColors:true,side:T.FrontSide})))
    normals.length=fringe.length=shades.length=0
  }
  oval([0,0,0],[.69,.37,.465],ivory,0,1050)
  oval([-.239,.013,-.053],[.489,.361,.457],black,.07,920)
  finish(ribs)
  oval([-.56,.44,.17],[.35,.218,.245],0xe3cfb6,-.25,430)
  // A continuous swept tail, rooted in the rump with a feathered, upturned tip.
  const curl=new T.CatmullRomCurve3([
    [-.64,.6,-.19],[-.87,.52,-.09],[-.95,.46,.14],[-.84,.412,.36],
    [-.58,.404,.478],[-.34,.422,.53],[-.205,.493,.513],[-.178,.605,.462]
  ].map(p=>new T.Vector3(...p)))
  const steps=50,sides=16,frames=curl.computeFrenetFrames(steps,false)
  const points:number[]=[],indices:number[]=[]
  for(let i=0;i<=steps;i++){
    const t=i/steps,p=curl.getPointAt(t)
    const radius=.001+(.083+.084*Math.sin(t*Math.PI))*(1-T.MathUtils.smoothstep(t,.62,1))
    for(let j=0;j<sides;j++){
      const a=j*2*Math.PI/sides
      const n=frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a))
      const surface=p.clone().addScaledVector(n,radius)
      points.push(...surface.toArray())
      if(i===steps)continue
      const k=i*sides+j,b=i*sides+(j+1)%sides
      indices.push(k,b,k+sides,b,b+sides,k+sides)
      const flow=frames.tangents[i].clone().addScaledVector(n,random()*.32-.26)
      lock(surface,n,flow,radius*(.5+random()*.55),radius*.22,random()<.3?0xddbc96:ivory)
    }
  }
  const tail=new T.BufferGeometry()
  tail.setAttribute('position',new T.Float32BufferAttribute(points,3))
  tail.setIndex(indices)
  tail.computeVertexNormals()
  add(tail,0xf1dbbc)
  for(const s of [-1,1]){
    const x=.385+s*.177
    oval([x,.344,.447],[.152,.105,.201],ivory,0,130,.028)
    for(let j=-1;j<=1;j++)oval([x+j*.078,.34,.607-.022*Math.abs(j)],[.062,.07,.079],0xf5dfc4)
  }
  transform=new T.Matrix4().makeRotationFromEuler(new T.Euler(-.47,.22,-.105)).setPosition(.38,.663,.217)
  // The blaze and eye masks are coat colors on one continuous skull.
  function faceColor(x:number,y:number){
    const blaze=.083+.17*Math.max(y,0)+.009*Math.sin(y*31)
    if(Math.abs(x)<blaze || y<-.02-.23*Math.abs(x))return ivory
    return y<.09?0x443933:0x30303a
  }
  const skull=new T.SphereGeometry(1,64,44).scale(.423,.373,.351)
  const positions=skull.attributes.position
  const pigment=new T.Color(),coat=new Float32Array(positions.count*3)
  for(let i=0;i<positions.count;i++){
    pigment.setHex(faceColor(positions.getX(i),positions.getY(i))).toArray(coat,i*3)
  }
  skull.setAttribute('color',new T.BufferAttribute(coat,3))
  add(skull,ivory)
  for(let i=0;i<(compact?1350:2300);i++){
    const v=new T.Vector3().setFromSphericalCoords(1,Math.acos(random()*2-1),random()*Math.PI*2)
    const scale=new T.Vector3(.423,.373,.351)
    const n=v.clone().divide(scale).normalize()
    const root=v.multiply(scale).addScaledVector(n,-.002)
    const flow=new T.Vector3(n.x*.56,-.91,n.z*.22).normalize()
    lock(root,n,flow,.019+random()*.018,.009,faceColor(root.x,root.y))
  }
  for(const s of [-1,1]){
    oval([s*.387,-.056,.044],[.161,.315,.196],black,s*.27,780,.076)
    for(let i=0;i<6;i++){
      oval([s*(.321+i*.036),-.158+.022*i,.17-i*.013],[.047,.182+.02*Math.sin(i),.062],i%2?0x19171e:0x26252e,s*(.18+.044*i),70,.062)
    }
    stroke([[s*.095,.056,.346],[s*.154,.032,.333],[s*.213,.03,.31],[s*.281,.071,.261]],.014,0x070609)
    stroke([[s*.244,.044,.291],[s*.272,.04,.274],[s*.294,.056,.254]],.006,0x0a090b)
    oval([s*.109,-.114,.311],[.16,.125,.129],ivory,s*.14,415,.036)
    for(let i=0;i<3;i++){
      const x=s*(.117+i*.027),y=-.111-(i%2)*.026
      oval([x,y,.438-i*.005],[.008,.008,.006],0x886c54)
      stroke([[x,y,.436-i*.005],[s*.235,y-.008,.443],[s*(.316+i*.015),y-.048+i*.015,.434]],.002,0xdbc7ae)
    }
  }
  oval([0,-.223,.278],[.157,.064,.094],0xe4cfb7,0,140,.026)
  stroke([[0,-.081,.445],[0,-.137,.437],[0,-.168,.417]],.008,0x3c2922)
  for(const s of [-1,1])stroke([[0,-.167,.417],[s*.056,-.188,.403],[s*.114,-.184,.397]],.006,0x543c32)
  oval([0,-.046,.431],[.105,.068,.059],0x171419)
  for(const s of [-1,1])oval([s*.051,-.055,.48],[.023,.014,.009],0x030305,s*.42)
  oval([-.023,-.016,.482],[.024,.008,.006],0x8d9299)
  finish(bed)
  return ribs
}


