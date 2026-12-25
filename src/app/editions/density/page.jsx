"use client";

import {useState} from "react";

const editions=[
  [10,"Human Authority"],
  [11,"Editorial Prestige"],
  [12,"Uplift Enterprise"]
];

const modes=[
  ["original","Original R12.2 spacing"],
  ["balanced","Balanced R12.3"],
  ["compact","Compact R12.3"]
];

export default function DensityReview(){

  const [scene,setScene]=useState("story");
  const [tools,setTools]=useState(true);

  return(
    <main className="densityBoard">

      <style>{`
        .densityBoard,
        .densityBoard *{
          box-sizing:border-box
        }

        .densityBoard{
          min-height:100vh;
          background:#f7f7f3;
          color:#172239;
          padding:clamp(24px,6vw,100px);
          font:16px/1.5 system-ui,sans-serif
        }

        .densityBoard h1{
          font-size:clamp(38px,5vw,78px);
          letter-spacing:-.06em;
          line-height:1.04;
          margin:20px 0
        }

        .densityBoard article{
          display:grid;
          grid-template-columns:
            minmax(200px,1.1fr)
            repeat(3,minmax(0,1fr));
          align-items:center;
          gap:14px;
          padding:30px 0;
          border-top:1px solid #cdd1d6
        }

        .densityBoard h2{
          margin:0;
          font-size:24px;
          letter-spacing:-.04em
        }

        .densityBoard a,
        .densityBoard button{
          color:inherit;
          background:white;
          border:1px solid #d4d8df;
          padding:14px 18px;
          border-radius:30px;
          text-decoration:none;
          cursor:pointer;
          text-align:center;
          font:inherit
        }

        .densityBoard a:hover,
        .densityBoard button:hover{
          background:#e9edf3
        }

        .densityBoard .selected,
        .densityBoard button[aria-pressed=true]{
          color:white;
          background:#172239;
          border-color:#172239
        }

        .densityBoard .controls{
          display:flex;
          flex-wrap:wrap;
          align-items:center;
          gap:12px;
          margin:32px 0
        }

        .densityBoard p{
          max-width:68ch
        }

        @media(max-width:900px){
          .densityBoard article{
            grid-template-columns:1fr
          }
        }
      `}</style>

      <small>
        FUTUREFUNDED　 /　 R12.3　 /　 LOCAL REVIEW
      </small>

      <h1>Vertical rhythm & density.</h1>

      <p>
        Compare three spacing systems across all
        three flagship editions. Use the measurement
        panel to inspect actual section heights.
      </p>

      <div className="controls">

        {[
          ["auto","Automatic introduction"],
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

        <label>
          <input
            type="checkbox"
            checked={tools}
            onChange={e=>setTools(e.target.checked)}
          />
          Show measurements
        </label>

      </div>

      {editions.map(([id,name])=>(

        <article key={id}>

          <h2>{id}　{name}</h2>

          {modes.map(([mode,label])=>(

            <a
              key={mode}
              className={mode==="balanced"
                ?"selected":""}
              href={
                "/editions/community/"+id+
                "?scene="+scene+
                "&density="+mode+
                "&measure="+(tools?"1":"0")
              }
              target="_blank"
              rel="noreferrer"
            >
              {label} ↗
            </a>

          ))}

        </article>

      ))}

      <div className="controls">

        <a href="/editions">
          Main review board
        </a>

        <a href="/editions/compare">
          Side-by-side comparison
        </a>

      </div>

      <p>
        Keyboard shortcut — Alt + Shift + D opens
        the measurement controls inside an edition.
      </p>

    </main>
  );
}
