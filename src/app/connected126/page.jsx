export const metadata={
 title:"FutureFunded | R12.6 Finalists",
 robots:{index:false,follow:false}
};

export default function Board(){

 const editions=[
  [10,"Human Authority","#17293b"],
  [11,"Editorial Prestige","#67492f"]
 ];

 return (
 <main style={{
   maxWidth:1320,
   margin:"auto",
   padding:"64px 6%",
   fontFamily:"Arial,sans-serif",
   color:"#172338"
 }}>

 <small>FUTUREFUNDED　 /　 R12.6　 /　 LOCAL REVIEW</small>

 <h1 style={{
    fontSize:"clamp(36px,5vw,72px)",
    letterSpacing:"-.055em",
    lineHeight:1.02
 }}>
 Connected fundraising experience
 </h1>

 <p>Explore contributions, sponsors, reporting and campaign planning.</p>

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
  ["Play introduction","auto"],
  ["Hold story","story"],
  ["Open Campaign Studio","studio"]
 ].map(([label,scene])=>
 <a key={scene}
  href={"/editions/community/"+n+"?review=1&scene="+scene}
  target="_blank"
  rel="noreferrer"
  style={{
    padding:"14px 21px",
    borderRadius:30,
    background:scene==="auto"?color:"white",
    color:scene==="auto"?"white":color,
    border:"1px solid #ccd1da",
    textDecoration:"none"
  }}>
  {label} ↗
 </a>
 )}

 </div>

 <div style={{
   position:"relative",
   overflow:"hidden",
   height:470,
   background:"#f5f5f5",
   border:"1px solid #ddd"
 }}>
 <iframe
  title={name}
  loading="lazy"
  src={"/editions/community/"+n+"?review=1&scene=story"}
  style={{
    width:"200%",
    height:940,
    border:0,
    transform:"scale(.5)",
    transformOrigin:"top left"
  }}
 />
 </div>

 </section>
 )}

 <p>Local creative review · Sample contributions only.</p>
 <a href="/editions">Historical editions ↗</a>

 </main>
 );
}
