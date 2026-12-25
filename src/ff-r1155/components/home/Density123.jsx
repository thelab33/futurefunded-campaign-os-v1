"use client";

import {useEffect,useState,useRef} from "react";

const targets=[
  ["01 Hero","#flagship"],
  ["02 Gallery","#community-experience"],
  ["03 Platform","#r12-platform"],
  ["04 Solutions","#r12-solutions"],
  ["05 Infrastructure","#r12-infrastructure"],
  ["06 Closing",".r12-closing"],
  ["Footer",".r12-footer"]
];

function measure(){
  const root=document.documentElement;

  const rows=targets.map(([name,selector])=>{
    const el=document.querySelector(selector);
    return [
      name,
      el?Math.round(el.getBoundingClientRect().height):null
    ];
  });

  return {
    rows,
    total:root.scrollHeight,
    width:root.clientWidth,
    overflow:Math.max(
      0,root.scrollWidth-root.clientWidth
    ),
    scene:document.querySelector(
      "#flagship"
    )?.dataset.scene||"loading"
  };
}

export default function Density123(){

  const anchor=useRef(null);
  const [mode,setMode]=useState("balanced");
  const [enabled,setEnabled]=useState(false);
  const [open,setOpen]=useState(false);
  const [result,setResult]=useState(null);
  const [baseline,setBaseline]=useState(null);

  useEffect(()=>{

    const q=new URLSearchParams(location.search);

    const selected=q.get("density");

    const initial=[
      "original","balanced","compact"
    ].includes(selected)?selected:"balanced";

    const host=anchor.current?.closest(".density123");

    if(host)host.dataset.density=initial;

    setMode(initial);

    if(q.get("measure")==="1"){
      setEnabled(true);
      setOpen(true);
    }

    const shortcut=e=>{
      if(
        e.altKey&&
        e.shiftKey&&
        e.code==="KeyD"
      ){
        e.preventDefault();
        setEnabled(true);
        setOpen(v=>!v);
      }
    };

    window.addEventListener("keydown",shortcut);

    return ()=>window.removeEventListener(
      "keydown",shortcut
    );
  },[]);

  useEffect(()=>{

    const host=anchor.current?.closest(".density123");

    if(!host)return;

    host.dataset.density=mode;

    if(!open)return;

    const read=()=>setResult(measure());

    let frame=0;

    const schedule=()=>{
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(read);
    };

    const observer=new ResizeObserver(schedule);

    targets.forEach(([,selector])=>{
      const el=document.querySelector(selector);
      if(el)observer.observe(el);
    });

    window.addEventListener("resize",schedule);

    schedule();

    return ()=>{
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize",schedule);
    };

  },[mode,open]);

  function compare(){

    const host=anchor.current.closest(".density123");

    const current=host.dataset.density;

    host.dataset.density="original";

    const before=measure();

    host.dataset.density=current;

    const after=measure();

    setBaseline(before);
    setResult(after);
  }

  function exportData(){

    const payload={
      edition:document.querySelector(
        "#flagship"
      )?.dataset.id,
      mode,
      measured:new Date().toISOString(),
      current:measure(),
      original:baseline
    };

    const blob=new Blob(
      [JSON.stringify(payload,null,2)],
      {type:"application/json"}
    );

    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");

    a.href=url;
    a.download="FutureFunded-R12.3-density-"+
      payload.edition+"-"+mode+".json";

    a.click();

    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  const comparable=baseline&&result&&
    baseline.width===result.width&&
    baseline.scene===result.scene;

  const change=comparable
    ?((baseline.total-result.total)/
      baseline.total*100).toFixed(1)
    :null;

  return(
    <>
      <span ref={anchor} hidden/>

      {enabled&&(
        <button
          className="ff123-toggle"
          onClick={()=>setOpen(v=>!v)}
          aria-expanded={open}
        >
          Density · {mode}
        </button>
      )}

      {enabled&&open&&(
        <aside
          className="ff123-panel"
          aria-label="Density review"
        >

          <strong>R12.3 · Vertical rhythm</strong>

          <div className="ff123-options">

            {["original","balanced","compact"].map(m=>(
              <button
                key={m}
                aria-pressed={mode===m}
                onClick={()=>setMode(m)}
              >
                {m}
              </button>
            ))}

          </div>

          {result&&(
            <>

              <div className="ff123-row">
                <span>Viewport</span>
                <strong>{result.width}px</strong>
              </div>

              <div className="ff123-row">
                <span>Hero state</span>
                <strong>{result.scene}</strong>
              </div>

              {result.rows.map(([name,height])=>(
                <div className="ff123-row" key={name}>
                  <span>{name}</span>
                  <strong>
                    {height===null?"Missing":height+"px"}
                  </strong>
                </div>
              ))}

              <div className="ff123-row">
                <span>Total document</span>
                <strong>{result.total}px</strong>
              </div>

              <div className="ff123-row">
                <span>Horizontal overflow</span>
                <strong>{result.overflow}px</strong>
              </div>

              {comparable&&(
                <>
                  <div className="ff123-row">
                    <span>Original layout</span>
                    <strong>{baseline.total}px</strong>
                  </div>

                  <div className="ff123-row">
                    <span>Height reduction</span>
                    <strong>{change}%</strong>
                  </div>
                </>
              )}

            </>
          )}

          <div className="ff123-options">

            <button onClick={compare}>
              Compare original
            </button>

            <button onClick={exportData}>
              Export JSON
            </button>

            <button onClick={()=>{
              setOpen(false);
              setEnabled(false);
            }}>
              Hide tools
            </button>

          </div>

          <small>
            Measure after the introduction settles.
            Repeat after changing viewport or scene.
          </small>

        </aside>
      )}
    </>
  );
}
