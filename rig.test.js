import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {template,bind,sample,motion} from './rig.js'
for(let type of ['custom','quad','wing','chain'])test(type+' hierarchy and normalized skin',()=>{
 const g=new T.SphereGeometry(2,16,12),defs=template(type)
 defs.forEach((b,i)=>assert(i?b.p>=0&&b.p<i:b.p===-1))
 bind(g,defs,65)
 const {skinIndex,skinWeight}=g.attributes
 for(let j=0;j<skinWeight.count;j++){
 let s=0
 for(let k=0;k<4;k++){s+=skinWeight.getComponent(j,k);assert(skinIndex.getComponent(j,k)<defs.length)}
 assert(Math.abs(s-1)<1e-5)
 }
})
test('keyframe interpolation and holds',()=>{
 let keys={20:[0,2,4],80:[60,42,24]}
 assert.deepEqual(sample(keys,50),[30,22,14]);assert.deepEqual(sample(keys,110),keys[80])
})
test('walk and flight close the loop',()=>{
 for(let c of ['walk','fly']) for(let b of template('wing')){
 let start=motion(b.n,0,c,1),end=motion(b.n,120,c,1)
 assert(start.every((v,i)=>Math.abs(v-end[i])<1e-6))
 }
})
