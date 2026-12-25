
"use client";

import {useEffect,useRef} from "react";

export default function Uplift117({
 progress=1,color="#354DB0",depth=1
}){
 const ref=useRef(null);

 useEffect(()=>{
  const canvas=ref.current;
  if(!canvas)return;

  const ctx=canvas.getContext("2d");
  if(!ctx)return;

  function paint(){
   const rect=canvas.getBoundingClientRect();
   if(!rect.width||!rect.height)return;

   const dpr=Math.min(2,window.devicePixelRatio||1);
   const w=rect.width,h=rect.height;

   canvas.width=w*dpr;
   canvas.height=h*dpr;

   ctx.setTransform(dpr,0,0,dpr,0,0);
   ctx.clearRect(0,0,w,h);

   const unit=Math.min(w,h)*.335;
   const a=(1-progress)*.65*depth-.19;
   const pitch=-.28+(1-progress)*.24;

   function point(t,side){
    const twist=t*.5+.72;

    let x=(1.03+side*.295*Math.cos(twist))*Math.cos(t);
    let y=(.79+side*.295*Math.cos(twist))*Math.sin(t);
    let z=.52*Math.sin(2*t)+side*.295*Math.sin(twist);

    const xx=x*Math.cos(a)-z*Math.sin(a);
    const zz=x*Math.sin(a)+z*Math.cos(a);

    const yy=y*Math.cos(pitch)-zz*Math.sin(pitch);
    const z2=y*Math.sin(pitch)+zz*Math.cos(pitch);

    const scale=3.5/(3.5-z2);

    return {
     x:w*.5+xx*unit*scale,
     y:h*.5+yy*unit*scale,
     z:z2
    };
   }

   const faces=[];

   for(let i=0;i<320;i++){
    const t=i/320*Math.PI*2;
    const t2=(i+1)/320*Math.PI*2;

    const points=[
     point(t,-1),point(t,1),
     point(t2,1),point(t2,-1)
    ];

    faces.push({
     points,
     t,
     z:points.reduce((a,p)=>a+p.z,0)/4
    });
   }

   faces.sort((a,b)=>a.z-b.z);

   for(const f of faces){
    const [u,v]=f.points;

    const light=.5+.5*Math.sin(f.t*2+.65);

    const gradient=ctx.createLinearGradient(
     u.x,u.y,v.x,v.y
    );

    gradient.addColorStop(0,"#EEF2FF");
    gradient.addColorStop(.12,"#A7B9F6");
    gradient.addColorStop(.44,color);
    gradient.addColorStop(.76,"#54469E");
    gradient.addColorStop(1,"#E8E5FF");

    ctx.beginPath();

    f.points.forEach((p,i)=>{
     if(i===0)ctx.moveTo(p.x,p.y);
     else ctx.lineTo(p.x,p.y);
    });

    ctx.closePath();
    ctx.fillStyle=gradient;
    ctx.fill();

    ctx.lineWidth=.35;
    ctx.strokeStyle=gradient;
    ctx.stroke();

    ctx.fillStyle=
     "rgba(255,255,255,"+(light*.105)+")";
    ctx.fill();
   }
  }

  paint();

  const resize=new ResizeObserver(paint);
  resize.observe(canvas);
  return ()=>resize.disconnect();

 },[progress,color,depth]);

 return <canvas className="u116"
  aria-hidden="true" ref={ref}/>;
}
