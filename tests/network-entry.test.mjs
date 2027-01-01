import {test} from 'node:test';
import assert from 'node:assert/strict';

test('3D network entry renders in reduced motion, pauses and preserves fallback',async()=>{
  const oldGlobals={};
  const keys=['matchMedia','document','window','devicePixelRatio','IntersectionObserver','ResizeObserver','requestAnimationFrame','cancelAnimationFrame'];
  for(const key of keys)oldGlobals[key]=Object.getOwnPropertyDescriptor(globalThis,key);
  const define=(key,value)=>Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
  let frames=0,strokes=0,gradients=0,draws=0;
  const listeners={};
  const gradient=()=>({addColorStop(){}});
  const context={setTransform(){},clearRect(){draws++;},beginPath(){},moveTo(){},lineTo(){},stroke(){strokes++;},closePath(){},fill(){},fillRect(){},arc(){},setLineDash(){},createLinearGradient(){gradients++;return gradient();},createRadialGradient(){return gradient();}};
  const toggle={hidden:true,textContent:'Pause visual',addEventListener(type,fn){listeners[type]=fn;}};
  const canvas={getContext:()=>context};
  const scene={dataset:{},querySelector(selector){return selector==='canvas'?canvas:toggle;},getBoundingClientRect:()=>({width:320,height:320,left:0,top:0}),addEventListener(){}};
  const fallbackToggle={hidden:true};
  const fallback={dataset:{},querySelector(selector){return selector==='canvas'?{getContext:()=>null}:fallbackToggle;}};
  class Observer{constructor(cb){this.cb=cb;}observe(){}disconnect(){}}
  define('matchMedia',()=>({matches:true,addEventListener(){}}));
  define('document',{hidden:false,querySelectorAll:()=>[scene,fallback],addEventListener(){}});
  define('window',{addEventListener(){}});
  define('devicePixelRatio',2);
  define('IntersectionObserver',Observer);define('ResizeObserver',Observer);
  define('requestAnimationFrame',()=>{frames++;return frames;});
  define('cancelAnimationFrame',()=>{});
  try{
    await import('../network.js?network-entry');
    assert.equal(scene.dataset.rendered,'true');
    assert.equal(toggle.hidden,false);
    assert.equal(toggle.textContent,'Play visual');
    assert.equal(frames,0,'reduced motion uses a static frame');
    assert.ok(draws>0&&gradients>0&&strokes>0);
    listeners.click();assert.equal(toggle.textContent,'Pause visual');assert.ok(frames>0);
    listeners.click();assert.equal(toggle.textContent,'Play visual');assert.ok(draws>1);
    assert.equal(fallback.dataset.rendered,undefined);
    assert.equal(fallbackToggle.hidden,true,'unavailable canvas leaves static fallback');
  }finally{for(const [key,descriptor] of Object.entries(oldGlobals)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}
});
