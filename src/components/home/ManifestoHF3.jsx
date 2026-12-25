"use client";

import {useState, useEffect, useId} from "react";
import {useSearchParams} from "next/navigation";
import "./ManifestoHF3.css";

const studies = [
  "Architectural Authority",
  "Editorial Maison",
  "Human Impact"
];

const principles = [
  ["01", "Your identity", "A fundraising experience shaped around your organization."],
  ["02", "Your relationships", "Bring supporters and community partners closer to your mission."],
  ["03", "Your purpose", "Keep the work that matters at the center of the experience."]
];

const photography = ["/ff-compact/assets/school-art.webp", "/media/futurefunded/canvas-v31/arts-campaign.webp", "/media/futurefunded/home/official/faith-community.webp"];

function Sculpture(){
  const id = useId().replace(/:/g,"");

  return (
    <svg
      className="ffm3-sculpture"
      viewBox="0 0 720 660"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id+"jade"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a5c6b2"/>
          <stop offset="38%" stopColor="#497b64"/>
          <stop offset="100%" stopColor="#173b30"/>
        </linearGradient>

        <linearGradient id={id+"bronze"} x1="0" y1="0" x2="1" y2=".8">
          <stop offset="0%" stopColor="#f3e1bc"/>
          <stop offset="46%" stopColor="#b49a6d"/>
          <stop offset="100%" stopColor="#665338"/>
        </linearGradient>

        <linearGradient id={id+"stone"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f3eee1"/>
          <stop offset="100%" stopColor="#899d8c"/>
        </linearGradient>

        <radialGradient id={id+"halo"}>
          <stop offset="0%" stopColor="#b6d7bd" stopOpacity=".32"/>
          <stop offset="100%" stopColor="#b6d7bd" stopOpacity="0"/>
        </radialGradient>

        <filter id={id+"shadow"} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="22"/>
        </filter>
      </defs>

      <circle cx="380" cy="285" r="285" fill={`url(#${id}halo)`}/>

      <g opacity=".13" fill="none" stroke="#d9e5d8">
        <circle cx="360" cy="300" r="260"/>
        <circle cx="360" cy="300" r="220"/>
        <path d="M30 300H690 M360 30V590"/>
      </g>

      <ellipse
        cx="365" cy="575" rx="250" ry="38"
        fill="#06170f"
        opacity=".65"
        filter={`url(#${id}shadow)`}
      />

      <g className="ffm3-object">
        <path
          d="M112 551V230L344 65 576 230V551H509V264L344 146 179 264V551Z"
          fill={`url(#${id}jade)`}
        />
        <path
          d="M344 65L382 83 614 248V551H576V230Z"
          fill="#102e25"
        />
        <path
          d="M179 264L344 146 382 164 217 282V551H179Z"
          fill="#244e3e"
        />

        <path
          d="M222 551V310L360 208 498 310V551H450V334L360 269 270 334V551Z"
          fill={`url(#${id}bronze)`}
        />
        <path
          d="M360 208L385 221 523 323V551H498V310Z"
          fill="#786444"
        />

        <path
          d="M310 551V386L372 339 434 386V551Z"
          fill={`url(#${id}stone)`}
        />
        <path
          d="M372 339L398 353 460 400V551H434V386Z"
          fill="#7d9382"
        />

        <path
          d="M112 551H614L651 572H149Z"
          fill="#b4c0aa"
          opacity=".45"
        />
        <path
          d="M149 572H651V588H149Z"
          fill="#17372b"
        />

        <g stroke="#f3ead5" opacity=".35" fill="none">
          <path d="M112 230L344 65 576 230"/>
          <path d="M222 310L360 208 498 310"/>
          <path d="M310 386L372 339 434 386"/>
        </g>
      </g>
    </svg>
  );
}

function ManifestoCopy(){
  return (
    <div className="ffm3-copy">
      <span className="ffm3-kicker">
        03 / THE FUTUREFUNDED DIFFERENCE
      </span>

      <h2 id="ff31-engage-title">
        <span>Your cause.</span>
        <span>Your community.</span>
        <em>Your name above the door.</em>
      </h2>

      <p>
        Fundraising should strengthen your
        organization’s identity, not replace it.
      </p>
    </div>
  );
}

function Architectural(){
  return (
    <div className="ffm3-architecture">
      <div className="ffm3-architecture-main">
        <ManifestoCopy/>

        <div className="ffm3-art">
          <span className="ffm3-art-index">
            FORM / 001
          </span>

          <Sculpture/>

          <span className="ffm3-art-caption">
            BUILT AROUND YOUR ORGANIZATION
          </span>
        </div>
      </div>

      <div className="ffm3-inscription">
        <span>FUTUREFUNDED</span>
        <span>One connected fundraising platform.</span>
        <span>01 — 03</span>
      </div>

      <div className="ffm3-principles">
        {principles.map(([n,t,d])=>(
          <article key={n}>
            <small>{n}</small>
            <h3>{t}</h3>
            <p>{d}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function Editorial(){
  return (
    <div className="ffm3-editorial">
      <div className="ffm3-publication">
        <span>FUTUREFUNDED</span>
        <span>THE ORGANIZATION EDITION</span>
        <span>VOL. 01</span>
      </div>

      <div className="ffm3-editorial-heading">
        <ManifestoCopy/>
        <div className="ffm3-editorial-note">
          <span>THE PRINCIPLE</span>
          <p>
            Technology should serve the mission.
            The mission should never have to serve
            the technology.
          </p>
        </div>
      </div>

      <div className="ffm3-spread">
        <figure className="ffm3-editorial-photo">
          {photography[0] ? (
            <img src={photography[0]} alt="Community campaign imagery"/>
          ) : <Sculpture/>}
          <figcaption>
            FIG. 01 — THE PEOPLE BEHIND THE PURPOSE
          </figcaption>
        </figure>

        <div className="ffm3-editorial-story">
          <span className="ffm3-dropmark">F.</span>
          <span className="ffm3-kicker">
            DESIGNED AROUND YOU
          </span>

          <h3>
            A platform that puts
            <em> your organization first.</em>
          </h3>

          <p>
            Your story deserves a recognizable home.
            Your supporters deserve a connected
            experience. Your mission deserves room
            to grow.
          </p>

          <div className="ffm3-editorial-lines">
            {principles.map(([n,t])=>(
              <div key={n}>
                <small>{n}</small>
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>

        <figure className="ffm3-editorial-detail">
          {photography[1] ? (
            <img src={photography[1]} alt="Organization campaign imagery"/>
          ) : <Sculpture/>}
        </figure>
      </div>

      <div className="ffm3-editorial-end">
        Your brand. Our technology. One shared purpose.
      </div>
    </div>
  );
}

function HumanImpact(){
  return (
    <div className="ffm3-human">
      <div className="ffm3-human-intro">
        <ManifestoCopy/>
        <span className="ffm3-human-index">
          PEOPLE / PURPOSE / POSSIBILITY
        </span>
      </div>

      <div className="ffm3-film">
        {principles.map(([n,t,d],i)=>(
          <figure key={n} className={"ffm3-frame frame-"+i}>
            {photography[i] ? (
              <img src={photography[i]} alt="Community organization imagery"/>
            ) : (
              <div className="ffm3-film-fallback">
                <Sculpture/>
              </div>
            )}

            <div className="ffm3-film-caption">
              <span>CHAPTER {n}</span>
              <h3>{t}.</h3>
              <p>{d}</p>
            </div>
          </figure>
        ))}
      </div>

      <div className="ffm3-human-end">
        <span>BEHIND EVERY MISSION, A COMMUNITY.</span>
        <p>
          The technology is ours.
          <em> The story is yours.</em>
        </p>
      </div>
    </div>
  );
}

export default function ManifestoHF3({ed}){
  const params = useSearchParams();
  const review = params.get("review") === "1";
  const requested = params.get("manifesto");
  const defaultStudy = String(ed)==="11" ? 1 : 0;

  const [study,setStudy] = useState(defaultStudy);

  useEffect(()=>{
    const selected = ["a","b","c"].indexOf(requested);
    setStudy(selected >= 0 ? selected : defaultStudy);
  },[requested,defaultStudy]);

  return (
    <section
      id="r12-platform"
      className={"ffm3 ffm3-study-"+study}
      aria-labelledby="ff31-engage-title"
      data-hf3-study={study}
    >
      <div id="r12-solutions" className="ffm3-anchor"/>

      {review && (
        <nav className="ffm3-review" aria-label="Manifesto creative review">
          <span>HF3 / CREATIVE ATELIER</span>
          <div>
            {studies.map((name,i)=>(
              <button
                key={name}
                type="button"
                aria-pressed={study===i}
                onClick={()=>setStudy(i)}
              >
                <small>{["A","B","C"][i]}</small>
                {name}
              </button>
            ))}
          </div>
        </nav>
      )}

      <div className="ffm3-composition" key={study}>
        {study===0 ? <Architectural/> :
         study===1 ? <Editorial/> :
         <HumanImpact/>}
      </div>
    </section>
  );
}
