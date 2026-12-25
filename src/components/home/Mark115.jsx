"use client";
import {useEffect,useRef} from "react";
export default function Mark112({warm}){
 const host=useRef(null);
 useEffect(()=>{
  const el=host.current;
  if(!el||!el.offsetWidth)return;
  let closed=false,dispose=()=>{};
  async function draw(){
   const T=await import("three");
   const {RoomEnvironment}=await import("three/examples/jsm/environments/RoomEnvironment.js");
   if(closed||!window.WebGL2RenderingContext)return;
   const r=new T.WebGLRenderer({antialias:true,alpha:true});
   dispose=()=>r.dispose();
   r.setSize(512,384,false);r.toneMapping=T.ACESFilmicToneMapping;
   const scene=new T.Scene(),cam=new T.OrthographicCamera(-2.7,2.7,2.025,-2.025,.1,50);
   cam.position.set(0,0,10);
   const gen=new T.PMREMGenerator(r),room=new RoomEnvironment(),env=gen.fromScene(room,.035);
   scene.environment=env.texture;
   const g=new T.Group();scene.add(g);
   for(const sign of [-1,1]){
    const shape=new T.Shape();
    shape.moveTo(.18,1.66);shape.lineTo(1.89,.96);shape.quadraticCurveTo(2.18,.84,2.18,.52);
    shape.lineTo(2.18,-1.5);shape.lineTo(1.45,-1.5);shape.lineTo(1.45,-.45);
    shape.lineTo(.49,-.11);shape.lineTo(.49,.36);shape.lineTo(1.45,.03);shape.lineTo(1.45,.51);
    shape.lineTo(.18,1.04);shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:.46,bevelSize:.072,bevelThickness:.06,bevelSegments:6});
    const mat=new T.MeshPhysicalMaterial({color:warm?(sign<0?0x976940:0xe2c59d):(sign<0?0x354db0:0x805fc6),metalness:.65,roughness:.19,clearcoat:.8});
    const mesh=new T.Mesh(geo,mat);mesh.scale.x=sign;mesh.rotation.y=sign*.28;g.add(mesh);
   }
   const light=new T.DirectionalLight(0xffffff,2);light.position.set(-3,5,5);scene.add(light);
   const rim=new T.DirectionalLight(0xaebdff,2.3);rim.position.set(4,2,-3);scene.add(rim);g.rotation.set(-.16,-.21,.01);r.render(scene,cam);
   el.append(r.domElement);el.dataset.render="physical";
   dispose=()=>{r.domElement.remove();g.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});env.dispose();room.dispose();gen.dispose();r.dispose();delete el.dataset.render};
  }
  draw().catch(()=>{el.dataset.render="vector"});
  return()=>{closed=true;dispose()};
 },[warm]);
 return <div className="mark112" aria-hidden="true" ref={host}><svg viewBox="0 0 100 75"><path fill="currentColor" d="M47 6 11 21Q6 23 6 30V68H21V47L41 40V30L21 37V30L47 19Z"/><path fill={warm?"#c69e73":"#7056b5"} d="M53 6 89 21Q94 23 94 30V68H79V47L59 40V30L79 37V30L53 19Z"/></svg></div>
}