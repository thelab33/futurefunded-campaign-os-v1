export const metadata={
 title:"FutureFunded / Flagship Product Craftsmanship",
 robots:{index:false,follow:false}
}

export default function Craft21(){

 const editions=[
  {
   id:10,
   title:"Human Authority",
   description:"Documentary photography and cinematic storytelling.",
   color:"#172c40"
  },
  {
   id:11,
   title:"Editorial Prestige",
   description:"Editorial typography and warm architectural composition.",
   color:"#795532"
  }
 ]

 return (
  <main style={{
   minHeight:"100vh",
   background:"#f8f8f5",
   color:"#202638",
   padding:"clamp(24px,7vw,110px)",
   fontFamily:"system-ui,sans-serif"
  }}>

   <div style={{
    maxWidth:1180,
    margin:"0 auto"
   }}>

    <div style={{
     fontSize:13,
     letterSpacing:2,
     fontWeight:700
    }}>
     FUTUREFUNDED　 /　 R11.21-HF1
    </div>

    <h1 style={{
     fontSize:"clamp(44px,6vw,84px)",
     lineHeight:1,
     letterSpacing:"-.06em",
     margin:"24px 0"
    }}>
     Flagship craftsmanship.
    </h1>

    <p style={{
     fontSize:18,
     lineHeight:1.6,
     maxWidth:580,
     marginBottom:48
    }}>
     Two expressions of one white-label fundraising platform.
    </p>

    {editions.map(e=>

     <section key={e.id} style={{
      display:"flex",
      alignItems:"center",
      justifyContent:"space-between",
      gap:24,
      flexWrap:"wrap",
      borderTop:"1px solid #ccd0d3",
      padding:"38px 0"
     }}>

      <div>

       <small style={{
        color:e.color,
        letterSpacing:1.5,
        fontWeight:700
       }}>
        EDITION {e.id}
       </small>

       <h2 style={{
        fontSize:"clamp(28px,3vw,42px)",
        letterSpacing:"-.045em",
        margin:"8px 0"
       }}>
        {e.title}
       </h2>

       <p style={{fontSize:15}}>
        {e.description}
       </p>

      </div>

      <div style={{
       display:"flex",
       flexWrap:"wrap",
       gap:10
      }}>

       {[
        ["auto","Full introduction"],
        ["story","Story"],
        ["studio","Campaign Studio"]
       ].map(([scene,label])=>

        <a
         key={scene}
         href={"/editions/community/"+e.id+"?review=1&scene="+scene}
         target="_blank"
         rel="noreferrer"
         style={{
          display:"inline-block",
          textDecoration:"none",
          padding:"14px 18px",
          background:scene==="auto"?e.color:"white",
          color:scene==="auto"?"white":e.color,
          border:"1px solid #0002",
          borderRadius:5,
          fontSize:14,
          fontWeight:600
         }}
        >
         {label} ↗
        </a>

       )}

      </div>

     </section>

    )}

    <div style={{
     borderTop:"1px solid #ccd0d3",
     paddingTop:22,
     fontSize:13,
     color:"#555"
    }}>
     Local creative review · Two active finalists · R11.20 preserved
    </div>

   </div>

  </main>
 )
}
