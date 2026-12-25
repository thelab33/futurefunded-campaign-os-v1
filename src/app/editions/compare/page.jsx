"use client";

import {useState,useEffect} from "react";

const editions=[
  [10,"Human Authority"],
  [11,"Editorial Prestige"],
  [12,"Uplift Enterprise"]
];

const sections=[
  ["flagship","01 Introduction"],
  ["community-experience","02 Gallery"],
  ["r12-platform","03 Platform"],
  ["r12-solutions","04 Solutions"],
  ["r12-infrastructure","05 Infrastructure"],
  ["closing","06 Closing"]
];

export default function Comparison(){

  const [scene,setScene]=useState("story");
  const [width,setWidth]=useState(1440);
  const [left,setLeft]=useState(10);
  const [right,setRight]=useState(11);
  const [replay,setReplay]=useState(0);
  const [screen,setScreen]=useState(1400);
  const [notes,setNotes]=useState({});
  const [ready,setReady]=useState(false);
  const [report,setReport]=useState("");

  useEffect(()=>{
    const resize=()=>setScreen(window.innerWidth);

    resize();
    window.addEventListener("resize",resize);

    try{
      setNotes(JSON.parse(
        localStorage.getItem("ff121-review")||"{}"
      ));
    }catch{}

    setReady(true);

    return ()=>window.removeEventListener(
      "resize",resize
    );
  },[]);

  useEffect(()=>{
    if(!ready)return;

    try{
      localStorage.setItem(
        "ff121-review",
        JSON.stringify(notes)
      );
    }catch{
      setReport("Local browser storage unavailable.");
    }
  },[notes,ready]);

  function saveNote(id,key,value){
    setNotes(previous=>({
      ...previous,
      [id]:{
        ...(previous[id]||{}),
        [key]:value
      }
    }));
  }

  function jump(id){
    document.querySelectorAll(
      ".ff121-frame"
    ).forEach(frame=>{
      const doc=frame.contentDocument;
      if(!doc)return;

      const target=id==="closing"
        ?doc.querySelector(".r12-closing")
        :doc.getElementById(id);

      if(target){
        frame.contentWindow.scrollTo({
          top:target.getBoundingClientRect().top+
            frame.contentWindow.scrollY,
          behavior:"instant"
        });
      }
    });
  }

  function audit(){

    const results=[];

    document.querySelectorAll(
      ".ff121-frame"
    ).forEach(frame=>{

      try{
        const doc=frame.contentDocument;
        const root=doc.documentElement;
        const expected=frame.dataset.id;
        const issues=[];

        const hero=doc.querySelector("#flagship");

        if(hero?.dataset.id!==expected)
          issues.push("Hero identity");

        if(
          doc.querySelector("[data-community116]")
            ?.dataset.community116!==expected
        )issues.push("Gallery identity");

        if(!doc.querySelector(".ff121-"+expected))
          issues.push("Commercial identity");

        if(root.scrollWidth>root.clientWidth+2)
          issues.push("Horizontal overflow");

        if(doc.querySelectorAll(
          ".ff121 .r12-tabs button"
        ).length!==5)
          issues.push("Product tour");

        if(!doc.querySelector("#r12-organizations"))
          issues.push("Organization experience");

        if(!doc.querySelector("#r12-individuals"))
          issues.push("Individual experience");

        results.push(
          expected+" · "+
          root.clientWidth+"px · "+
          (issues.length?issues.join(", "):"PASS")
        );

      }catch{
        results.push("Preview still loading");
      }
    });

    setReport(results.join("    /    "));
  }

  function exportReview(){

    const blob=new Blob(
      [JSON.stringify(notes,null,2)],
      {type:"application/json"}
    );

    const url=URL.createObjectURL(blob);

    const a=document.createElement("a");

    a.href=url;
    a.download="FutureFunded-R12.1-Review.json";
    a.click();

    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  const available=screen>850
    ?(screen-94)/2
    :screen-56;

  const scale=Math.max(
    .12,
    Math.min(1,available/width)
  );

  const height=width<=390?844:950;

  return(
    <main className="review121">

      <style>{`
        .review121,
        .review121 *{
          box-sizing:border-box
        }

        .review121{
          min-height:100vh;
          padding:24px;
          background:#f7f7f3;
          color:#172239;
          font:14px/1.5 system-ui,sans-serif
        }

        .review121 h1{
          font-size:clamp(34px,4vw,65px);
          letter-spacing:-.055em;
          line-height:1.05;
          margin:18px 0 28px
        }

        .review121 h2{
          font-size:23px;
          letter-spacing:-.04em
        }

        .review121 a{
          color:inherit;
          text-underline-offset:4px
        }

        .review121 button,
        .review121 select,
        .review121 input,
        .review121 textarea{
          background:white;
          color:#172239;
          border:1px solid #cbd1da;
          border-radius:8px;
          font:inherit;
          min-height:44px;
          padding:10px 14px
        }

        .review121 button{
          cursor:pointer
        }

        .review121 button:hover{
          background:#e8edf4
        }

        .review121 button[aria-pressed=true]{
          color:white;
          background:#172239
        }

        .rv121-controls{
          display:flex;
          flex-wrap:wrap;
          align-items:center;
          gap:8px;
          margin:14px 0
        }

        .rv121-grid{
          display:grid;
          grid-template-columns:
            minmax(0,1fr) minmax(0,1fr);
          gap:18px;
          margin-top:20px
        }

        .rv121-pane{
          min-width:0
        }

        .rv121-window{
          overflow:hidden;
          background:white;
          border:1px solid #d8dee7;
          border-radius:10px;
          margin:12px 0;
          max-width:100%
        }

        .rv121-window iframe{
          display:block;
          border:0;
          transform-origin:top left
        }

        .review121 textarea{
          display:block;
          width:100%;
          min-height:110px;
          margin-top:12px;
          resize:vertical
        }

        .rv121-report{
          padding:15px;
          border-radius:8px;
          background:#e3e9ef
        }

        @media(max-width:850px){
          .review121{
            padding:16px
          }

          .rv121-grid{
            grid-template-columns:1fr
          }
        }
      `}</style>

      <a href="/editions">
        ← Three Flagship Editions
      </a>

      <h1>Compare creative directions.</h1>

      <div className="rv121-controls">

        {[
          ["auto","Play introduction"],
          ["story","Hold story"],
          ["studio","Campaign Studio"]
        ].map(([id,label])=>(
          <button
            key={id}
            aria-pressed={scene===id}
            onClick={()=>setScene(id)}
          >
            {label}
          </button>
        ))}

        <button onClick={()=>setReplay(v=>v+1)}>
          Replay both ↻
        </button>

        <select
          aria-label="Viewport width"
          value={width}
          onChange={e=>setWidth(Number(e.target.value))}
        >
          {[1440,1280,1024,961,960,768,390].map(n=>(
            <option key={n} value={n}>
              {n}px
            </option>
          ))}
        </select>

        <button onClick={audit}>
          Check layouts
        </button>

        <button onClick={exportReview}>
          Export review
        </button>

      </div>

      <div className="rv121-controls">
        {sections.map(([id,label])=>(
          <button key={id} onClick={()=>jump(id)}>
            {label}
          </button>
        ))}
      </div>

      {report&&(
        <div className="rv121-report" role="status">
          {report}
        </div>
      )}

      <div className="rv121-grid">

        {[left,right].map((id,index)=>{

          const setter=index===0?setLeft:setRight;

          const title=editions.find(
            item=>item[0]===id
          )[1];

          const url="/editions/community/"+id+
            "?review=1&scene="+scene;

          return(
            <article
              className="rv121-pane"
              key={index}
            >

              <div className="rv121-controls">

                <select
                  aria-label={
                    index===0?"Left edition":"Right edition"
                  }
                  value={id}
                  onChange={e=>
                    setter(Number(e.target.value))
                  }
                >
                  {editions.map(([n,name])=>(
                    <option key={n} value={n}>
                      {n} — {name}
                    </option>
                  ))}
                </select>

                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Full screen ↗
                </a>

              </div>

              <div
                className="rv121-window"
                style={{
                  width:width*scale+2,
                  height:height*scale+2
                }}
              >
                <iframe
                  key={id+"-"+scene+"-"+replay}
                  className="ff121-frame"
                  data-id={id}
                  src={url}
                  title={title}
                  width={width}
                  height={height}
                  style={{
                    transform:"scale("+scale+")"
                  }}
                />
              </div>

              <h2>{title}</h2>

              <label>
                Creative score / 100{" "}
                <input
                  type="number"
                  min="0"
                  max="100"
                  style={{width:90}}
                  value={notes[id]?.rating??""}
                  onChange={e=>
                    saveNote(id,"rating",e.target.value)
                  }
                />
              </label>

              <textarea
                aria-label={title+" notes"}
                placeholder="What should we keep, remove or elevate?"
                value={notes[id]?.text||""}
                onChange={e=>
                  saveNote(id,"text",e.target.value)
                }
              />

            </article>
          );
        })}

      </div>

      <p>
        Ratings and notes are saved locally in this
        browser for the current address. Export your
        review before switching ports.
      </p>

    </main>
  );
}
