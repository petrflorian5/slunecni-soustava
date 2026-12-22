import {local,sun,camera,land} from './eagle'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {renderer} from './core'
camera.position.set(7,2.1,13);let control=new OrbitControls(camera,renderer.domElement);control.target.set(0,3,0);control.update()
window.cam=(...p)=>{camera.position.set(...p);control.update()}
land().then(()=>{window.ready=true;function tick(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.render(local,camera);requestAnimationFrame(tick)}tick()})
