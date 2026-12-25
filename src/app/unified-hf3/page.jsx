export default function Board(){
 const editions=[
  {
   id:10,
   name:"Human Authority",
   desc:"Documentary photography",
   color:"#172d42"
  },
  {
   id:11,
   name:"Editorial Prestige",
   desc:"Editorial composition",
   color:"#775633"
  }
 ]

 return (
  <main style={{
   minHeight:"100vh",
   background:"#f8f7f3",
   color:"#202b38",
   padding:"clamp(24px,7vw,100px)",
   fontFamily:"Arial,sans-serif"
  }}>
   <div style={{maxWidth:1150,margin:"auto"}}>
    <small style={{
     letterSpacing:2,
     fontWeight:700
    }}>
     FUTUREFUNDED　 /　 R11.22-HF3
    </small>

    <h1 style={{
     fontSize:"clamp(36px,5vw,72px)",
     letterSpacing:"-.055em",
     lineHeight:1.03,
     marginBottom:18
    }}>
     Unified product experience.
    </h1>

    <p style={{fontSize:18,lineHeight:1.6}}>
     Two finalists. One connected fundraising platform.
    </p>

    <div style={{
     display:"grid",
     gridTemplateColumns:
      "repeat(auto-fit,minmax(min(100%,340px),1fr))",
     gap:24,
     marginTop:50
    }}>
     {editions.map(x=>
      <section key={x.id} style={{
       background:"#fff",
       borderTop:"4px solid "+x.color,
       padding:28,
       boxShadow:"0 12px 36px #172d4210"
      }}>
       <small>EDITION {x.id}</small>
       <h2 style={{
        fontSize:31,
        letterSpacing:"-.04em",
        color:x.color
       }}>
        {x.name}
       </h2>
       <p>{x.desc}</p>

       {[
        ["auto","Full introduction"],
        ["story","Story"],
        ["studio","Campaign Studio"]
       ].map(([scene,label])=>
        <a
         key={scene}
         href={
          "/editions/community/"+x.id+
          "?review=1&scene="+scene
         }
         style={{
          display:"block",
          padding:"17px 19px",
          marginTop:10,
          background:scene==="auto"?x.color:"#f4f4f2",
          color:scene==="auto"?"white":x.color,
          textDecoration:"none",
          fontWeight:600,
          borderRadius:6
         }}
        >
         {label} →
        </a>
       )}
      </section>
     )}
    </div>

    <p style={{
     marginTop:40,
     fontSize:13,
     opacity:.75
    }}>
     Local creative review · No live payments
    </p>
   </div>
  </main>
 )
}
