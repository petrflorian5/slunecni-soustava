import * as T from 'three'
import {V,model,geometry,random,drawMap,bar,pi} from './core'
import {ImprovedNoise} from 'three/addons/math/ImprovedNoise.js'
export const local=new T.Scene(), sun=new T.DirectionalLight(0xfffaf3,4),camera=new T.PerspectiveCamera(42,1,.02,3200)
export async function land(){
 let [lm,man]=await Promise.all([model('lm',7.04),model('astro',1.9)])
 local.add(lm,man);man.position.set(-4.5,0,3)
 let rng=random(),noise=new ImprovedNoise(),f=(x,z)=>noise.noise(x,z,38.2)
 let foil=drawMap(512,512,(c,w,h)=>{
 let d=c.createImageData(w,h)
 for(let i=0;i<w*h;i++){
 let x=i%w,y=i/w|0,t=0
 for(let s=2;s<65;s*=2)t+=Math.abs(f(x/s,y/s))*s**.67
 let u=35+13*t;d.data.set([u,u,u,255],i*4)}
 c.putImageData(d,0,0)})
 const gold=new T.MeshStandardMaterial({color:0xd77922,metalness:.61,roughness:.27,bumpMap:foil,bumpScale:.37,map:foil})
 let env=drawMap(512,256,(c,w,h)=>{c.fillStyle='#77716c';c.fillRect(0,h/2,w,h/2);c.fillStyle='#ffffff';c.fillRect(220,96,26,22);c.fillRect(62,115,53,60)})
 env.mapping=T.EquirectangularReflectionMapping;local.environment=env;local.environmentIntensity=.25
 lm.traverse(m=>{if(!m.isMesh)return
 let mat=m.material
 if(mat.name.startsWith('blinn1S')||mat.name.startsWith('blinn9S')){m.material=gold
 let g=m.geometry=m.geometry.index?m.geometry.toNonIndexed():m.geometry,p=g.attributes.position,uv=[]
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);uv.push(x*1.6+z*.91,y*1.73-z*.54+x*.43)}
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))}
 else{mat.metalness=.42;mat.roughness=.54}
 if(m.name==='pPlane2'||m.name==='pPlane1')m.visible=false
 })
 man.position.set(-1.6,0,5.5);man.rotation.y=.93
 man.updateMatrixWorld()
 man.traverse(m=>{if(!m.isMesh)return
 let p=m.geometry.attributes.position
 for(let i=0;i<p.count;i++){let v=V().fromBufferAttribute(p,i);m.localToWorld(v);man.worldToLocal(v)
 let x=v.x*man.scale.x,y=v.y*man.scale.x,z=v.z*man.scale.x
 if(Math.abs(x)>.19&&y>1.08){let a=Math.min(1.34,(Math.abs(x)-.19)*9),u=Math.abs(x)-.24,b=y-1.42
 v.set(Math.sign(x)*(.24+u*Math.cos(a)+b*Math.sin(a)),1.42-u*Math.sin(a)+b*Math.cos(a),z+.23*u).divideScalar(man.scale.x)}
 man.localToWorld(v);m.worldToLocal(v);p.setXYZ(i,v.x,v.y,v.z)}m.geometry.computeVertexNormals()})
 let flag=drawMap(512,270,c=>{for(let i=0;i<13;i++){c.fillStyle=i%2?'white':'#ae1324';c.fillRect(0,270*i/13,512,22)}c.fillStyle='#112449';c.fillRect(0,0,210,146);c.fillStyle='white';for(let i=0;i<9;i++)for(let j=0;j<6-i%2;j++)c.fillRect(12+35*j+i%2*17,6+i*16,7,7)})
 flag.colorSpace=T.SRGBColorSpace
 const fm=new T.MeshStandardMaterial({map:flag,side:T.DoubleSide}), fg=new T.PlaneGeometry(1.47,.85,60,30)
 for(let i=0;i<fg.attributes.position.count;i++){let p=fg.attributes.position,x=p.getX(i),y=p.getY(i);p.setZ(i,.095*Math.sin(20*x+3*y)+.028*f(x*12,y*5))}fg.computeVertexNormals()
 bar(local,V(-6,-.5,3),V(-6,2.4,3),.018,0xaaaaaa);geometry(local,fg,fm,-6.73,1.96,3)
 geometry(local,new T.PlaneGeometry(.61,.32),fm,1.57,1.77,1.57).rotation.y=pi/4
 let steel=new T.MeshStandardMaterial({color:0xb3aea6,metalness:.65,roughness:.36}),black=new T.MeshStandardMaterial({color:0x151619,roughness:.66})
 let hatch=geometry(local,new T.BoxGeometry(.85,.76,.048),steel,.05,4.07,1.9)
 const plate=drawMap(512,512,c=>{c.fillStyle='#767673';c.fillRect(0,0,512,512);c.strokeStyle='#282828';c.lineWidth=8;c.strokeRect(12,12,488,488);c.font='bold 34px Arial';c.fillStyle='black';c.fillText('EAGLE   •   LM-5',125,85);c.fillStyle='#89220a';c.fillText('OPEN  ➞',175,355)})
 geometry(local,new T.PlaneGeometry(.81,.71),new T.MeshStandardMaterial({map:plate}),.05,4.07,1.927)
 bar(local,V(-.09,4,1.97),V(.19,4,1.97),.028,black)
 for(let s of [-1,1]){
 let win=new T.BufferGeometry();win.setAttribute('position',new T.Float32BufferAttribute([.05+.19*s,5.25,2.18,.05+.98*s,5.2,1.91,.05+.32*s,4.68,2.21],3));win.computeVertexNormals()
 geometry(local,win,new T.MeshStandardMaterial({color:0x080c10,roughness:.08,metalness:.74,side:T.DoubleSide}))
 for(let j=0;j<3;j++)bar(local,V().fromBufferAttribute(win.attributes.position,j),V().fromBufferAttribute(win.attributes.position,(j+1)%3),.023,steel)
 }
 let rivets=new T.InstancedMesh(new T.SphereGeometry(.011,12,8),steel,60)
 for(let i=0;i<60;i++){let x=i%15*.053-.37;let y=Math.floor(i/15)
 rivets.setMatrixAt(i,new T.Matrix4().makeTranslation(y<2?x:(y===2?-.34:.44),y<2?3.72+y*.70:4.07+(x-.05)*.83,1.931))}
 local.add(rivets)
 for(let i=0;i<8;i++){let side=new T.Group();local.add(side);side.rotation.y=i*pi/4
 for(let j=0;j<4;j++){let panel=geometry(side,new T.BoxGeometry(.417,1.79,.042,8,28,1),i%2===0&&j%3===0?black:gold,-.645+j*.43,2.25,2.142)
 let p=panel.geometry.attributes.position
 for(let k=0;k<p.count;k++)p.setZ(k,p.getZ(k)+rng()*.024);panel.geometry.computeVertexNormals()}
 bar(side,V(-.845,2.98,2.196),V(.845,2.98,2.196),.024,black)
 bar(side,V(-.845,1.38,2.196),V(.845,1.38,2.196),.018,steel)
 }
 const boot=drawMap(64,128,c=>{c.fillStyle='#494749';c.beginPath();c.roundRect(2,1,60,126,21);c.fill();c.fillStyle='#938e85';for(let i=0;i<9;i++)c.fillRect(6,9+i*13,52,5)})
 const bootMat=new T.MeshBasicMaterial({map:boot,transparent:true,opacity:.63,depthWrite:false})
 for(let i=0;i<34;i++){
 let a=i/33*2.7,x=-2+2.25*Math.cos(a)+(i%2?.1:-.1),z=3.98+Math.sin(a)*2.09
 let m=geometry(local,new T.PlaneGeometry(.15,.31),bootMat,x,height(x,z)+.032,z);m.castShadow=false;m.rotation.order='YXZ';m.rotation.set(-pi/2,-a+.2*rng(),0)}
 function height(x,z){
 let h=0;for(let s=16;s>.07;s*=.5)h+=s*.077*f(x/s,z/s)
 return h*Math.min(1,Math.max(0,Math.hypot(x,z)-4.5)*.079)-.005+.036*f(x*5,z*5)
 }
 const ground=new T.PlaneGeometry(1,1,228,228).rotateX(-pi/2),p=ground.attributes.position
 for(let i=0;i<p.count;i++){let q=v=>v*40*(1+Math.pow(v*2,8)*25),x=q(p.getX(i)),z=q(p.getZ(i));p.setXYZ(i,x,height(x,z),z)}
 for(let i=0;i<p.count;i++)ground.attributes.uv.setXY(i,p.getX(i)/80,p.getZ(i)/80);ground.computeVertexNormals()
 let map=drawMap(1024,1024,(ctx,w,h)=>{let img=ctx.createImageData(w,h)
 for(let i=0;i<w*h;i++){let x=i%w,y=i/w|0,val=95+rng()*175+f(x/8,y/8)*35+f(x/32,y/32)*28;img.data.set([val,val,val,255],4*i)}ctx.putImageData(img,0,0)})
 map.repeat.set(24,24)
 geometry(local,ground,new T.MeshStandardMaterial({color:0xbdb9b7,map,bumpMap:map,bumpScale:.2}))
 let rock=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({color:0x807b78,flatShading:true}),3200);rock.castShadow=rock.receiveShadow=true
 for(let i=0;i<3200;i++){let o=new T.Object3D(),x=rng()*50-25,z=rng()*50-25,r=.009+.12*rng()**8;o.position.set(x,height(x,z),z);o.scale.set(r,r*.6,r*1.1);o.rotation.set(rng(),rng()*7,rng());o.updateMatrix();rock.setMatrixAt(i,o.matrix)}
 local.add(rock)
 sun.position.set(45,12,-9);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{top:12,bottom:-12,left:-12,right:12,far:90});sun.shadow.normalBias=.009;sun.shadow.bias=-.0001;local.add(sun,new T.HemisphereLight(0xddedff,0xd7bda2,.115))
}
