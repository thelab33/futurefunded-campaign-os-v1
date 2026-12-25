export const metadata={
 title:"FutureFunded | White-Label Exhibition",
 robots:{index:false,follow:false}
};

export default function ExhibitionBoard(){

 const editions=[
  [10,"Human Authority","#17293b"],
  [11,"Editorial Prestige","#67492f"],
  [12,"Uplift Enterprise","#354db0"]
 ];

 return (
 <main style={{
   maxWidth:1320,
   margin:"auto",
   padding:"64px 6%",
   fontFamily:"Arial,sans-serif",
   color:"#172338"
 }}>

 <small>
 FUTUREFUNDED　 /　 R11.18　 /　 LOCAL REVIEW
 </small>

 <h1 style={{
    fontSize:"clamp(36px,5vw,72px)",
    letterSpacing:"-.055em",
    lineHeight:1.02
 }}>
 White-Label Exhibition
 </h1>

 <p>
 Three creative interpretations.
 One connected fundraising platform.
 </p>

 {editions.map(([n,name,color])=>

 <section key={n} style={{
   padding:"40px 0",
   borderTop:"1px solid #ccd1da"
 }}>

 <h2 style={{
    fontSize:32,
    letterSpacing:"-.04em",
    color
 }}>
 {n}　{name}
 </h2>

 <div style={{
   display:"flex",
   flexWrap:"wrap",
   gap:12,
   marginBottom:24
 }}>

 {[
  ["Play introduction","?scene=auto"],
  ["Hold story","?scene=story"],
  ["Campaign Studio","?scene=studio"],
  ["White-label","#r12-solutions"],
  ["Campaign features","#r12-platform"],
  ["Organizer Studio","#organizer-demo"]
 ].map(([label,suffix])=>

 <a
  key={label}
  href={"/editions/community/"+n+suffix}
  target="_blank"
  rel="noreferrer"
  style={{
    padding:"13px 19px",
    borderRadius:30,
    background:
      label==="Play introduction"?color:"white",
    color:
      label==="Play introduction"?"white":color,
    border:"1px solid #ccd1da",
    textDecoration:"none"
  }}>

 {label} ↗

 </a>
 )}

 </div>

 </section>
 )}

 <a href="/editions">Historical review board ↗</a>

 <p>
 Local creative candidate.
 No production or payment changes.
 </p>

 </main>
 );
}
