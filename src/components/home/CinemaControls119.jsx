
"use client";

import {useEffect,useState} from "react";

export const copy115=[
 {
  kicker:"Community fundraising, beautifully connected.",
  lines:["Your mission.","A platform to","fund it."],
  italic:2,
  sub:"Create a fundraising experience that feels like you. Bring your community together and turn generosity into lasting impact.",
  action:"Start fundraising"
 },
 {
  kicker:"For the people making things happen.",
  lines:["Good things","grow together."],
  italic:1,
  sub:"A beautiful way to bring your community together and fund what matters.",
  action:"Bring your mission to life"
 },
 {
  kicker:"Fundraising for the next generation.",
  lines:["BUILT FOR","BIGGER THINGS."],
  italic:-1,
  sub:"From the first contribution to the next milestone. Give your community the power to make it happen.",
  action:"Start something meaningful"
 },
 {
  kicker:"Introducing FutureFunded",
  lines:["The art of","bringing people","together."],
  italic:2,
  sub:"Beautifully branded fundraising. Thoughtfully connected experiences. One platform for everything that matters.",
  action:"Discover FutureFunded"
 },
 {
  kicker:"The platform behind your purpose.",
  lines:["Your brand.","Your community.","Your platform."],
  italic:-1,
  sub:"Launch branded campaigns, welcome supporters and manage fundraising from one connected workspace.",
  action:"Explore the platform"
 },
 {
  kicker:"FutureFunded / Community fundraising",
  lines:["Make your","mission possible."],
  italic:1,
  sub:"Create a fundraising experience your community will love. Bring donations and sponsorships together under your brand.",
  action:"Start fundraising"
 }
];

export const palettes115=[
 ["Imperial Sapphire","#3046A5","#F5F5FA","#151C35"],
 ["Champagne Atelier","#89643D","#F6F1E9","#302C27"],
 ["Botanical Estate","#215943","#F2F3EC","#172F28"],
 ["Oxblood Editorial","#812C43","#F8F1EF","#321B23"],
 ["Mediterranean","#205C85","#F3F6F8","#142C45"],
 ["Carbon Porcelain","#343B48","#F7F7F5","#202124"],
 ["Imperial Plum","#684287","#F6F3F8","#281D36"],
 ["Italian Terracotta","#A94B32","#F8F3EC","#35261F"]
];

export const fonts115=[
 ["Atelier",'"Bodoni Moda",Georgia,serif','Manrope,Arial,sans-serif','"Bodoni Moda",Georgia,serif'],
 ["Monument",'"Archivo Black",Impact,sans-serif','Inter,Arial,sans-serif','"Archivo Black",Impact,sans-serif'],
 ["Maison",'"Instrument Serif",Georgia,serif','"DM Sans",Arial,sans-serif','"Instrument Serif",Georgia,serif'],
 ["Forma",'"Plus Jakarta Sans",Arial,sans-serif','Inter,Arial,sans-serif','Georgia,serif'],
 ["Studio",'"Space Grotesk",Arial,sans-serif','Manrope,Arial,sans-serif','Georgia,serif'],
 ["Prestige",'"Playfair Display",Georgia,serif','Outfit,Arial,sans-serif','"Playfair Display",Georgia,serif'],
 ["Modernist",'"Bricolage Grotesque",Arial,sans-serif','"DM Sans",Arial,sans-serif','"Instrument Serif",Georgia,serif'],
 ["Signature",'"Instrument Sans",Arial,sans-serif','"Instrument Sans",Arial,sans-serif','"Instrument Serif",Georgia,serif']
];

export const defaults115=[
 {},
 {copy:1,font:2,palette:2,motion:1,scale:104,weight:400},
 {copy:2,font:1,palette:5,motion:2,scale:100,weight:400},
 {copy:0,font:0,palette:1,motion:3,scale:102,weight:500},
 {copy:4,font:4,palette:4,motion:4,scale:94,weight:600},
 {copy:5,font:7,palette:0,motion:5,scale:102,weight:600}
];

export function initial115(n){
 return {
  copy:0,font:7,palette:0,motion:0,
  scale:100,tracking:-55,leading:100,
  product:100,lift:0,shift:0,crop:38,
  saturation:100,contrast:104,depth:100,
  duration:3500,weight:550,review:false,
  ...defaults115[n],
 ...({
  1:{copy:1,font:2,palette:2,motion:1,scale:88,
     weight:400,tracking:-44,leading:98,duration:3500},
  2:{copy:2,font:1,palette:5,motion:2,scale:94,
     weight:400,tracking:-55,leading:96,duration:3500},
  3:{copy:0,font:0,palette:1,motion:3,scale:91,
     weight:500,tracking:-52,leading:103,duration:3500},
  4:{copy:4,font:4,palette:4,motion:4,scale:85,
     weight:600,tracking:-55,leading:99,duration:3500},
  5:{copy:5,font:7,palette:0,motion:9,scale:88,
     weight:600,tracking:-53,leading:99,duration:3500}
 })[n]
 };
}

export function useCinema119(n){
 const [value,setValue]=useState(()=>initial115(n));

 useEffect(()=>{
  const params=new URLSearchParams(location.search);
  let initial={};

  try{
   initial=JSON.parse(params.get("design")||"{}");
  }catch{}

  setValue({...initial115(n),...initial,
    review:params.get("review")==="1"});

  const receive=e=>{
   if(e.origin!==location.origin)return;
   if(e.data?.type==="FF115_CONFIG"){
    setValue(v=>({...v,...e.data.value,review:true}));
   }
  };

  window.addEventListener("message",receive);
  window.parent.postMessage({
   type:"FF115_READY",study:n+1
  },location.origin);

  return ()=>window.removeEventListener("message",receive);
 },[n]);

 useEffect(()=>{
  if(!value.review)return;
  document.documentElement.classList.add("ff115-review-only");
  return ()=>document.documentElement.classList.remove("ff115-review-only");
 },[value.review]);

 const f=fonts115[value.font]||fonts115[7];
 const p=palettes115[value.palette]||palettes115[0];

 return {
  ...value,
  fonts:f.slice(1),
  colors:p.slice(1)
 };
}
