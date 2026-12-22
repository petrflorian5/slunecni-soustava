import {local,sun,camera,land} from './eagle'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {renderer} from './core'
camera.position.set(3.5,1.8,14);let control=new OrbitControls(camera,renderer.domElement);control.target.set(0,3,0);control.update()
window.cam=(...p)=>{camera.position.set(...p);control.update()}
land().then(()=>{window.ready=true;function tick(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.render(local,camera);renderer.shadowMap.autoUpdate=false;requestAnimationFrame(tick)}tick()})
