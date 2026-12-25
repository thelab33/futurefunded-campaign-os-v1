
"use client";

import {useId} from "react";

export default function Uplift118({
 progress=1,color="#354DB0",depth=1
}){
 const uid=useId().replace(/:/g,"");
 const q=progress*progress*(3-2*progress);
 const r=1-q;

 const url=id=>"url(#"+uid+id+")";

 return (
  <svg className="uplift118"
   viewBox="0 0 700 500"
   role="presentation"
   aria-hidden="true"
   style={{
    transform:
     `perspective(1300px) rotateY(${r*-24*depth}deg)
      rotateX(${r*12}deg) translateY(${r*28}px)`
   }}>

   <defs>
    <linearGradient id={uid+"face"}
     x1="0%" y1="0%" x2="88%" y2="100%">
     <stop offset="0" stopColor="#E2E9FF"/>
     <stop offset=".18" stopColor="#90A5F0"/>
     <stop offset=".48" stopColor={color}/>
     <stop offset=".78" stopColor="#35459E"/>
     <stop offset="1" stopColor="#1B2B70"/>
    </linearGradient>

    <linearGradient id={uid+"right"}
      x1="0%" x2="100%" y1="100%" y2="0%">
     <stop offset="0" stopColor="#293478"/>
     <stop offset=".35" stopColor="#6752AB"/>
     <stop offset=".72" stopColor="#978DD1"/>
     <stop offset="1" stopColor="#EBEDFF"/>
    </linearGradient>

    <linearGradient id={uid+"edge"}
      x1="0%" x2="100%" y1="0%" y2="100%">
     <stop offset="0" stopColor="#E8ECFF"/>
     <stop offset=".48" stopColor="#9FAFE0"/>
     <stop offset="1" stopColor="#4D599D"/>
    </linearGradient>

    <linearGradient id={uid+"inside"}>
     <stop stopColor="#263573"/>
     <stop offset="1" stopColor="#172052"/>
    </linearGradient>

    <radialGradient id={uid+"reflection"}>
     <stop stopColor="#FFFFFF" stopOpacity=".66"/>
     <stop offset="1" stopColor="#FFFFFF" stopOpacity="0"/>
    </radialGradient>

    <filter id={uid+"shadow"}
     x="-35%" y="-80%" width="180%" height="260%">
     <feGaussianBlur stdDeviation="17"/>
    </filter>
   </defs>

   <ellipse cx="356" cy="424" rx="205" ry="26"
    fill="#29377A" opacity=".17"
    filter={url("shadow")}/>

   <g transform={`translate(${-r*35} ${r*15})`}>
    <path
     d="M324 53 L132 144 Q92 164 92 202
        L92 385 L132 415 L132 226
        Q132 192 162 177 L336 94 Z"
     fill={url("edge")}/>

    <path
     d="M132 415 L220 380 L220 285
        L306 250 L306 187 L220 221
        L220 192 L307 155
        Q337 141 337 94 L337 69
        L170 143 Q132 160 132 203 Z"
     fill={url("face")}/>

    <path
     d="M220 285 L306 250 L282 231
        L201 262 Z"
     fill={url("inside")}/>

    <path
     d="M132 203 Q132 160 170 143
        L337 69"
     fill="none" stroke="#F0F3FF"
     strokeWidth="3.5" opacity=".82"/>

    <path
     d="M133 414 L133 203"
     stroke="#D9E2FF" strokeWidth="3"
     opacity=".68"/>

    <path
     d="M155 194 L315 118 L300 149 L155 247Z"
     fill={url("reflection")} opacity=".64"/>
   </g>

   <g transform={`translate(${r*35} ${r*15})`}>
    <path
     d="M376 53 L568 144 Q608 164 608 202
        L608 385 L568 415 L568 226
        Q568 192 538 177 L364 94 Z"
     fill={url("edge")}/>

    <path
     d="M568 415 L480 380 L480 285
        L394 250 L394 187 L480 221
        L480 192 L393 155
        Q363 141 363 94 L363 69
        L530 143 Q568 160 568 203 Z"
     fill={url("right")}/>

    <path
     d="M480 285 L394 250 L418 231 L499 262 Z"
     fill="#473B88"/>

    <path
     d="M568 203 Q568 160 530 143 L363 69"
     fill="none" stroke="#F5F4FF"
     strokeWidth="3.5" opacity=".9"/>

    <path d="M567 414 L567 203"
     stroke="#D9DBFF" strokeWidth="3"
     opacity=".7"/>

    <path
     d="M545 194 L385 118 L400 149 L545 247Z"
     fill={url("reflection")} opacity=".55"/>
   </g>

  </svg>
 );
}
