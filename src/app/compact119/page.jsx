export const metadata={
 title:"FutureFunded / R11.19",
 robots:{index:false,follow:false}
}

export default function Board(){

 const editions=[
  ["10","Human Authority","#192c40","Documentary photography"],
  ["11","Editorial Prestige","#765430","Editorial composition"],
  ["12","Uplift Enterprise","#334baa","Product-led presentation"]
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
    maxWidth:1150,
    margin:"0 auto"
   }}>

    <div style={{
     fontWeight:700,
     letterSpacing:2,
     fontSize:12
    }}>
     FUTUREFUNDED　 /　 R11.19
    </div>

    <h1 style={{
     fontSize:"clamp(38px,5vw,72px)",
     letterSpacing:"-.055em",
     lineHeight:1.05,
     margin:"22px 0"
    }}>
     Compact White-Label Exhibition.
    </h1>

    <p style={{
     marginBottom:45,
     lineHeight:1.6
    }}>
     Three flagship editions. One connected fundraising platform.
    </p>

    {editions.map(([id,name,color,description])=>

     <section key={id} style={{
      borderTop:"1px solid #ccd0d3",
      padding:"30px 0",
      display:"flex",
      gap:24,
      flexWrap:"wrap",
      alignItems:"center",
      justifyContent:"space-between"
     }}>

      <div>

       <small style={{color,fontWeight:700}}>
        EDITION {id}
       </small>

       <h2 style={{
        fontSize:30,
        letterSpacing:"-.045em",
        margin:"6px 0"
       }}>
        {name}
       </h2>

       <div style={{fontSize:15}}>
        {description}
       </div>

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
         href={"/editions/community/"+id+"?review=1&scene="+scene}
         target="_blank"
         rel="noreferrer"
         style={{
          display:"inline-block",
          textDecoration:"none",
          padding:"13px 17px",
          background:scene==="auto"?color:"white",
          color:scene==="auto"?"white":color,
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

    <p style={{
     borderTop:"1px solid #ccd0d3",
     paddingTop:24,
     fontSize:13,
     opacity:.75
    }}>
     Local creative preview · No payment activation
    </p>

   </div>

  </main>
 )
}
