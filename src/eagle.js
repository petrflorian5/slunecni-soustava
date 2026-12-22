import * as T from 'three'
import {V,model,geometry,random,drawMap,bar,pi} from './core'
import {ImprovedNoise} from 'three/addons/math/ImprovedNoise.js'
export const local=new T.Scene(), sun=new T.DirectionalLight(0xfffaf3,4),camera=new T.PerspectiveCamera(42,1,.02,5000)
export async function land(){
 let [lm,man]=await Promise.all([model('lm',7.04),model('astro',1.9)])
 local.add(lm,man);man.position.set(-4.5,0,3)
 let mats=new Set();lm.traverse(m=>{if(m.material&&!mats.has(m.material)){let a=m.material;mats.add(a);console.log(a.name,a.color.getHexString(),a.map?.name,a.roughness,a.metalness)}})
 lm.updateMatrixWorld();lm.traverse(m=>{if(m.isMesh){let b=new T.Box3().setFromObject(m,true);console.log(m.name,m.material?.name,...b.getCenter(V()).toArray().concat(b.getSize(V()).toArray()).map(x=>x.toFixed(2)))}})
 let rng=random(),noise=new ImprovedNoise(),f=(x,z)=>noise.noise(x,z,38.2)
 function height(x,z){
 let h=0;for(let s=32;s>.07;s*=.5)h+=s*.095*f(x/s,z/s)
 return h*Math.min(1,.018*(x*x+z*z))-.04
 }
 const ground=new T.PlaneGeometry(1,1,300,300).rotateX(-pi/2),p=ground.attributes.position
 for(let i=0;i<p.count;i++){let q=v=>v*40*(1+Math.pow(v*2,8)*180),x=q(p.getX(i)),z=q(p.getZ(i));p.setXYZ(i,x,height(x,z),z)}
 ground.computeVertexNormals()
 let map=drawMap(1024,1024,(ctx,w,h)=>{let img=ctx.createImageData(w,h)
 for(let i=0;i<w*h;i++){let x=i%w,y=i/w|0,val=161+rng()*82+f(x/8,y/8)*35+f(x/32,y/32)*28;img.data.set([val,val,val,255],4*i)}ctx.putImageData(img,0,0)})
 map.repeat.set(10,10)
 geometry(local,ground,new T.MeshStandardMaterial({color:0xbdb9b8,map,bumpMap:map,bumpScale:.035}))
 let rock=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({color:0x807b78,flatShading:true}),3500);rock.castShadow=rock.receiveShadow=true
 for(let i=0;i<3500;i++){let o=new T.Object3D(),x=rng()*50-25,z=rng()*50-25,r=.011+.18*rng()**8;o.position.set(x,height(x,z),z);o.scale.set(r,r*.6,r*1.1);o.rotation.set(rng(),rng()*7,rng());o.updateMatrix();rock.setMatrixAt(i,o.matrix)}
 local.add(rock)
 sun.position.set(45,14,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{top:12,bottom:-12,left:-12,right:12,far:90});sun.shadow.normalBias=.009;sun.shadow.bias=-.0001;local.add(sun,new T.HemisphereLight(0xddedff,0xd7bda2,.31))
}
