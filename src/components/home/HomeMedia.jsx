"use client";
import Image from "next/image";
import {useState} from "react";
export default function HomeMedia({src,alt,...props}) {
 const [failedSrc,setFailedSrc]=useState(null);
 if(failedSrc===src) return <span className={props.className} role={alt?"img":undefined} aria-label={alt?`${alt} — image unavailable`:undefined} aria-hidden={alt?undefined:true} style={{...props.style,background:"var(--surface-soft, #E8EDF5)",display:"grid",placeItems:"center",padding:12,color:"var(--muted, #526078)",fontSize:12}}>{alt?"Image unavailable":null}</span>;
 return <Image {...props} src={src} alt={alt} placeholder="empty" onError={()=>setFailedSrc(src)}/>;
}
