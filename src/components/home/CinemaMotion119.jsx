
"use client";

import {useLayoutEffect,useRef} from "react";

export function useCinemaMotion119(
 root,number,mode,progress,frameId,enabled
){
 const previous=useRef("story");
 const origin=useRef(null);
 const animation=useRef(null);
 const replay=useRef(frameId);

 useLayoutEffect(()=>{
  const host=root.current;
  if(!host)return;

  if(replay.current!==frameId){
   replay.current=frameId;
   origin.current=null;
   previous.current="story";
   animation.current?.cancel();
  }

  if(mode==="story"){
   const source=host.querySelector(
    number===2
     ?'.gallery116 button[aria-pressed="true"] img'
     :number===3
     ?'.panorama116 img'
     :number===4
     ?'.portrait116 img'
     :'.openingPhoto119 img'
   );

   if(source){
    const rect=source.getBoundingClientRect();

    if(rect.width>0&&rect.height>0){
     origin.current={
      src:source.currentSrc||source.src,
      x:rect.left,
      y:rect.top,
      width:rect.width,
      height:rect.height,
      position:getComputedStyle(source).objectPosition
     };
    }
   }

   previous.current="story";
   return;
  }

  if(previous.current==="studio")return;

  previous.current="studio";

  const target=host.querySelector(".image116 img");

  if(!enabled||!target||!origin.current)return;

  if(matchMedia("(prefers-reduced-motion: reduce)").matches){
   return;
  }

  const from=origin.current;
  const destination=target.getBoundingClientRect();

  if(destination.width<5||destination.height<5)return;

  const ghost=document.createElement("img");

  ghost.src=from.src;
  ghost.alt="";
  ghost.setAttribute("aria-hidden","true");

  Object.assign(ghost.style,{
   position:"fixed",
   zIndex:"9998",
   pointerEvents:"none",
   objectFit:"cover",
   objectPosition:from.position,
   left:from.x+"px",
   top:from.y+"px",
   width:from.width+"px",
   height:from.height+"px",
   maxWidth:"none",
   margin:"0",
   border:"0",
   borderRadius:number===3?"0":"5px",
   willChange:"left,top,width,height,opacity",
   boxShadow:"0 25px 70px -33px #14244755"
  });

  document.body.appendChild(ghost);

  const finish=()=>{
   ghost.remove();
  };

  const motion=ghost.animate([
   {
    left:from.x+"px",
    top:from.y+"px",
    width:from.width+"px",
    height:from.height+"px",
    opacity:1,
    borderRadius:number===3?"0":"5px"
   },
   {
    offset:.8,
    left:destination.left+"px",
    top:destination.top+"px",
    width:destination.width+"px",
    height:destination.height+"px",
    opacity:1,
    borderRadius:"7px"
   },
   {
    left:destination.left+"px",
    top:destination.top+"px",
    width:destination.width+"px",
    height:destination.height+"px",
    opacity:0,
    borderRadius:"7px"
   }
  ],{
   duration:850,
   easing:"cubic-bezier(.22,.75,.16,1)",
   fill:"forwards"
  });

  animation.current=motion;
  motion.onfinish=finish;
  motion.oncancel=finish;

  const cancel=()=>motion.cancel();

  window.addEventListener("resize",cancel,{once:true});
  window.addEventListener("scroll",cancel,{once:true});

  motion.finished.then(()=>{
   window.removeEventListener("resize",cancel);
   window.removeEventListener("scroll",cancel);
  }).catch(()=>{
   window.removeEventListener("resize",cancel);
   window.removeEventListener("scroll",cancel);
  });

 },[root,number,mode,progress,frameId,enabled]);

 useLayoutEffect(()=>{
  return ()=>animation.current?.cancel();
 },[]);

 return animation;
}
