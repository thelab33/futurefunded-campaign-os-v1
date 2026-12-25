export const metadata={
 title:"FutureFunded — Signature Exhibition Mastery",
 robots:{index:false,follow:false}
}

const editions=[
 {
  id:10,
  title:"Human Authority",
  description:"Documentary photography and institutional confidence.",
  color:"#15283b",
  paper:"#eef2f5"
 },
 {
  id:11,
  title:"Editorial Prestige",
  description:"Editorial photography and warm, refined typography.",
  color:"#785737",
  paper:"#f5eee3"
 }
]

export default function Board(){
 return (
  <main style={{
   minHeight:"100vh",
   background:"#faf9f6",
   color:"#17283a",
   fontFamily:"Arial,sans-serif",
   padding:"clamp(24px,6vw,92px)",
   boxSizing:"border-box"
  }}>

   <div style={{maxWidth:1200,margin:"auto"}}>

    <div style={{
     display:"flex",
     justifyContent:"space-between",
     alignItems:"center",
     gap:20,
     flexWrap:"wrap",
     paddingBottom:26,
     borderBottom:"1px solid #18283a22"
    }}>
     <strong style={{
      fontSize:24,
      letterSpacing:"-.04em"
     }}>
      FutureFunded
     </strong>

     <small style={{
      letterSpacing:2,
      fontWeight:700
     }}>
      R11.24　 /　 LOCAL REVIEW
     </small>
    </div>

    <h1 style={{
     fontSize:"clamp(40px,6vw,80px)",
     letterSpacing:"-.06em",
     lineHeight:1.02,
     margin:"60px 0 20px"
    }}>
     Signature architectural unification.
    </h1>

    <p style={{
     fontSize:19,
     lineHeight:1.6,
     maxWidth:620,
     color:"#465565"
    }}>
     Two creative directions for one white-label
     fundraising platform.
    </p>

    <div style={{
     display:"grid",
     gridTemplateColumns:
      "repeat(auto-fit,minmax(min(100%,360px),1fr))",
     gap:28,
     marginTop:44
    }}>

     {editions.map(x=>
      <article key={x.id} style={{
       background:x.paper,
       borderTop:"4px solid "+x.color,
       padding:"clamp(22px,3vw,40px)"
      }}>

       <small style={{
        color:x.color,
        letterSpacing:2,
        fontWeight:700
       }}>
        EDITION {x.id}
       </small>

       <h2 style={{
        fontSize:"clamp(29px,3vw,42px)",
        letterSpacing:"-.05em",
        margin:"18px 0 12px",
        color:x.color
       }}>
        {x.title}
       </h2>

       <p style={{
        fontSize:16,
        lineHeight:1.6,
        minHeight:52
       }}>
        {x.description}
       </p>

       {[
        ["auto","Full introduction"],
        ["story","Opening story"],
        ["studio","Campaign Studio"]
       ].map(([scene,label])=>
        <a
         key={scene}
         href={
          "/editions/community/"+x.id+
          "?review=1&scene="+scene
         }
         style={{
          display:"flex",
          justifyContent:"space-between",
          alignItems:"center",
          padding:"18px 20px",
          marginTop:10,
          borderRadius:x.id===10?12:4,
          textDecoration:"none",
          fontWeight:600,
          background:scene==="auto"?x.color:"#fff",
          color:scene==="auto"?"#fff":x.color
         }}
        >
         {label}
         <span>→</span>
        </a>
       )}

      </article>
     )}

    </div>

    <p style={{
     marginTop:42,
     fontSize:13,
     color:"#556374"
    }}>
     Independent creative candidate · Sample data ·
     No live payments
    </p>

   </div>
  </main>
 )
}
