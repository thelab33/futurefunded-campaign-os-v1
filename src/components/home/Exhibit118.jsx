"use client";
import "./CLI22.css";

import {useState,useRef} from "react"
import {usePathname} from "next/navigation"
import {QRCodeSVG} from "qrcode.react"
import {Tour} from "./Desk118"
import "./Commercial125.css"
import "./Compact119.css"
import "./Finish20.css"
import "./Polish21.css"
import "./UnifiedHF3.css"
import "./Signature23.css"
import "./Flagship23B.css"
import "./Flagship23B2.css"
function Crest(){return <svg width="32" height="28" viewBox="0 0 100 75" aria-hidden="true"><path fill="currentColor" d="M47 1 9 18Q2 21 2 29V74H23V49L43 42V29L23 36V30L47 19Z"/><path fill="#9775D2" d="M53 1 91 18Q98 21 98 29V74H77V49L57 42V29L77 36V30L53 19Z"/></svg>}

const url="https://getfuturefunded.com/c/connect-atx-elite"
const media="/media/connect-atx-elite/"

const photos=[
 "hero-team.webp",
 "archive-team-portrait.jpg",
 "archive-medal-team.avif",
 "kvue-feature-preview.webp"
]

const needs=[
 "Player access",
 "Practice",
 "Competition",
 "Travel",
 "Uniforms",
 "Equipment"
]

const shots=[
 "Team",
 "Coaches",
 "Medals",
 "KVUE"
]

const art=[
 "7th-gold.webp",
 ...needs.slice(1).map(
  x=>"needs/"+x.toLowerCase()+".webp"
 )
]

const captions=[
 "Help a family cover season fees.",
 "Reserve a court for weekly practice.",
 "Cover tournament entry fees.",
 "Help families reach away games.",
 "Outfit players for game day.",
 "Supply balls and training gear."
]

const tabs=[
 "Impact",
 "Sponsorships",
 "Media",
 "Sharing",
 "Season Journal"
]

const tiers=["$300","$750","$1,500"]

export default function Exhibit({draft:current,example:active,edit,request,team,teamDraft,selectTeam}){

 const [atx,setAtx]=useState(false)

 const draft=atx?teamDraft:current
 const example=atx?team:active

 const ed=usePathname().split("/").filter(Boolean).pop()

 const [tab,T]=useState(0)
 const [photo,F]=useState(0)
 const [need,N]=useState(0)
 const [tier,S]=useState(1)
 const [copy,C]=useState("Copy campaign link")

 const dialog=useRef(null)
 const opener=useRef(null)
 const org=draft.name?.trim()||example.name

 function openDesk(event){
  setAtx(event.currentTarget.id==="open119")
  opener.current=event.currentTarget
  if(!dialog.current.open){
   dialog.current.showModal()
  }
 }

 const picture=[
  need===0?photos[0]:art[need],
  photos[1],
  photos[photo],
  photos[2],
  photos[0]
 ][tab]

 const role=[
  "Supporting Sponsor",
  "Community Partner",
  "Season Partner"
 ][tier]

 const [company,setCompany]=useState("")
 const [expanded,expand]=useState(false)
 const [mediaOpen,setMediaOpen]=useState(false)
 const mediaDialog=useRef(null)
 const [audience,A]=useState(0)
 const [invitationStatus,setInvitationStatus]=useState("")

 const invite=[
  "Join us in helping Austin families cover the cost of basketball.",
  "Would your business like to sponsor Connect ATX Elite this season?"
 ][audience]

 function options(items,index,set,pics){

  return <div className="pick21">

   {items.map((x,i)=>

    <button
     type="button"
     key={x}
     aria-pressed={index===i}
     onClick={()=>set(i)}
    >

     {pics&&<img src={media+pics[i]} alt=""/>}

     {x}

    </button>

   )}

  </div>
 }

return <div className={"compact119 edition"+ed+" hf3-product"}>

  <section
   id="r12-platform"
   aria-label="FutureFunded platform tour"
  >

   <div className="bar" id="r12-solutions">

    <div>
     <small>Featured campaign　 /　 Connect ATX Elite</small>
     <h2>{(ed==="10"||ed==="11")?<>Inside a <em>season campaign.</em></>:<>Your fundraising platform <em>in action.</em></>}</h2>
    </div>

    <button
     type="button"
     className="desk"
     id="open119"
     onClick={openDesk}
    >
     <span>Preview Organizer Studio →</span>
     <small className="hf3-context">Team demo · {teamDraft.name||team.name}</small>
    </button>

   </div>

   <div
     onKeyDown={e=>{

      const keys=[
       "ArrowLeft",
       "ArrowRight",
       "Home",
       "End"
      ]

      if(!keys.includes(e.key))return

      e.preventDefault()

      const i=e.key==="Home"
       ?0
       :e.key==="End"
        ?4
        :(tab+(e.key==="ArrowLeft"?4:1))%5

      T(i)

      e.currentTarget
       .querySelectorAll("button")[i]
       .focus()

     }}
     className="r12-tabs"
    role="group"
    aria-label="Campaign features"
   >

    {tabs.map((t,i)=>
     <button
      type="button"
      key={t}
      onClick={()=>T(i)}
      aria-pressed={tab===i}
      aria-controls="hf3-feature-panel"
     >
      <span>0{i+1}　</span>{t}
     </button>
    )}

   </div>

   <div className={"stage119 mode"+tab}
    id="hf3-feature-panel"
    role="region"
    aria-label={tabs[tab]+" · Connect ATX Elite"}>

    <figure key={picture}>

     <img
      src={media+picture}
      alt={
       tab===0
        ?needs[need]+" · season fund"
        :tab===2
         ?shots[photo]
         :"Connect ATX Elite"
      }
     />

     <figcaption>

      {tab===1?

       <>
        <small>Recognition preview · {role}</small>
        {company.trim()||"Your business"}<small>{tiers[tier]} · {["Website credit","Logo and link","Featured placement"][tier]}</small>
       </>

       :

       <>
        Connect ATX <strong>Elite</strong>
        <small>2026 season fund · Austin, TX</small>
       </>

      }

     </figcaption>

    </figure>

    <div className="text119" key={tab}>

     {tab===0&&<>

      <small>Connect ATX Elite · Shared season fund</small>

      <h3 aria-live="polite">{captions[need]}</h3>

      <p className="why23" aria-live="polite">{[
 "One season fund helps Austin families cover the cost of playing together.",
 "$150 could help rent a court for practice.",
 "Entry fees give the team a place in the tournament.",
 "Travel support helps families reach games outside Austin.",
 "The fund helps cover jerseys for the whole roster.",
 "Players share basketballs and training gear throughout the season."
 ][need]}</p>{options(needs,need,N,art)}<div className="r1-impact-note"><small>Shared season fund</small><span>All gifts support the shared season fund. Funding priorities are illustrative, not restricted allocations.</span></div>

     </>}

     {tab===1&&<>

      <small>Partnerships · Inquiry only</small>

      <h3 aria-live="polite">{role}</h3>

      <div className="r1-tiers">{tiers.map((price,i)=><button key={price} type="button" aria-pressed={tier===i} onClick={()=>S(i)}><small>{["Supporting","Community","Season"][i]}</small><strong>{price}</strong><span>{["Website credit","Logo and link","Featured placement"][i]}</span></button>)}</div>

      <label>

       Preview your business name

       <input
        maxLength={36}
        value={company}
        onChange={e=>setCompany(e.target.value)}
        placeholder="Your business"
       />

      </label>

      <p>

       {[
        "Website acknowledgment",
        "Logo and website link",
        "Featured placement"
       ][tier]}

       {" "}· Subject to organizer approval.

      </p>

     </>}

     {tab===2&&<>

      <small>Team archive · 0{photo+1} / 04</small>

      <h3 aria-live="polite">

       {[
        "Inside the huddle",
        "Meet the program",
        "Tournament day",
        "The KVUE feature"
       ][photo]}

      </h3>

      {options(shots,photo,F,photos)}
      <div className="r1-media-actions"><button type="button" onClick={()=>F((photo+3)%4)}>← Previous</button><button type="button" onClick={()=>{setMediaOpen(true);mediaDialog.current.showModal()}}>Expand image ↗</button><button type="button" onClick={()=>F((photo+1)%4)}>Next →</button></div>

      {photo===3?

       <a
        className="link119"
        target="_blank"
        rel="noreferrer"
        href="https://www.kvue.com/article/features/the-connect-atx-austin-barbershop-basketball/269-e18054d5-ea8e-4250-a7c5-530ae391c3fc"
       >
        KVUE story ↗
       </a>

       :

       <p>
        {[
         "A courtside moment before play resumes.",
         "Players and coaches from the program archive.",
         "The team celebrates together after competition."
        ][photo]}
       </p>

      }

     </>}

     {tab===3&&<>

      <small>Community Relay · Test campaign</small>

      {options(
       ["Families","Businesses"],
       audience,
       i=>{
        A(i)
        C("Copy campaign link")
        setInvitationStatus("")
       }
      )}

      <div className="r1-invitation"><small>Connect ATX Elite · Invitation preview</small><strong>Fuel the season. Back every athlete.</strong><p>{invite}</p></div>

      <button
       type="button"
       className="link119"
       onClick={async()=>{

        try{

         await navigator.clipboard.writeText(
          invite+" "+url
         )

         setInvitationStatus("Invitation copied")

        }catch{

         setInvitationStatus(invite+" "+url)

        }

       }}
      >
       Copy invitation
      </button>

      <div
       className="status21"
       aria-live="polite"
      >
       {invitationStatus.includes("https://")?<label>Copy manually<textarea readOnly onFocus={e=>e.target.select()} value={invitationStatus}/></label>:invitationStatus}
      </div>

     </>}

     {tab===3&&
      <div className="relay">

       <QRCodeSVG id="code20"
        value={url}
        size={104}
        marginSize={3}
       />

       <div>

        <p>
         Print the code on game programs or share
         the campaign link.
        </p>

        <button
         type="button"
         className="link119"
         aria-live="polite"
         onClick={async()=>{
          try{
           await navigator.clipboard.writeText(url)
           C("Link copied")
          }catch{
           C(url)
          }
         }}
        >
         {copy}</button>

        <button
         type="button"
         className="link119"
         onClick={()=>{

          const svg=document.getElementById("code20")

          if(!svg)return

          const data=new XMLSerializer()
           .serializeToString(svg)

          const blob=new Blob(
           [data],
           {type:"image/svg+xml"}
          )

          const a=document.createElement("a")

          a.href=URL.createObjectURL(blob)

          a.download="Connect-ATX-Elite.svg"

          a.click();setInvitationStatus("QR download requested")

          setTimeout(
           ()=>URL.revokeObjectURL(a.href),
           5000
          )

         }}
        >
         Save QR code ↓
        </button>

       </div>

      </div>
     }

     {tab===4&&<>

      <small>Season Journal · Sample update · 2026 season</small>

      <h3>Building a stronger season together</h3>

      <p>
       Connect ATX Elite is working to give players
       regular court time and more opportunities to compete.
      </p>

      {expanded&&

       <p>
        The program thanked its community for helping
        athletes grow both on and off the court.
       </p>

      }

      <button
       type="button"
       className="link119"
       aria-expanded={expanded}
       onClick={()=>expand(!expanded)}
      >
       {expanded?"Show less":"More from the update"}
      </button>

     </>}

     <a
      className="link119"
      target="_blank"
      rel="noreferrer"
      href={url+[
      "?view=impact",
      "?view=partners",
      "?view=program",
      "",
      "?view=updates"
     ][tab]}
     >
      {[
      "Explore the impact",
      "See sponsorship options",
      "Meet the program",
      "Open campaign",
      "Read the journal"
     ][tab]} ↗
     </a>

    </div>

   </div>

  </section>

  <section
   className="rail119"
   aria-label="Platform details"
  >

   <details id="r12-organizations">

    <summary><span className="hf6-disc-label">Brand controls{(ed==="10"||ed==="11")&&<small>Identity, story and giving settings</small>}</span></summary>

    <p>
     Choose your organization name, logo, colors, story, photography and giving options in Campaign Studio. Preview the supporter experience before discussing publication.
    </p>

    <button
     type="button"
     onClick={()=>edit("identity")}
    >
     Customize this campaign ↑
    </button>

   </details>

   <details id="r12-partners">

    <summary><span className="hf6-disc-label">Agency partnerships{(ed==="10"||ed==="11")&&<small>Branded campaigns for your clients</small>}</span></summary>

    <p>
     Bring your client brief, brand requirements, campaign goals and approval process. Discuss the appropriate organizer access and publication workflow before launch.
    </p>

    <button
     type="button"
     onClick={()=>request("Partnership walkthrough")}
    >
     Discuss a partnership ↗
    </button>

   </details>

   <details id="r12-infrastructure">

    <summary><span className="hf6-disc-label">Pricing &amp; setup{(ed==="10"||ed==="11")&&<small>Fees, publishing and payout setup</small>}</span></summary>

    <p>
     Review payment processing, fees, payouts and refund
     terms alongside publishing permissions and financial
     reporting for your organization.
    </p>

    <button
     type="button"
     onClick={()=>request("Setup and pricing")}
    >
     Ask about pricing ↗
    </button>

   </details>

  </section>

  <footer>

   <div className="bar">

    <div><h2>See it in <em>your brand.</em></h2><p>Walk through your organization’s campaign, giving experience and organizer tools with our team.</p></div>

    <button
     type="button"
     className="desk"
     onClick={()=>request("Request a walkthrough")}
    >
     Request a walkthrough ↗
    </button>

   </div>

   <div className="links21">

    <div>

     <b><Crest/> FutureFunded</b>

     Branded fundraising websites and organizer tools for your community.

    </div>

    <div>

     <b>Platform</b>

     <a href="#community-experience">Campaigns</a>

     <button
      type="button"
      onClick={openDesk}
     >
      Preview Organizer Studio
     </button>

    </div>

    <div>

     <b>Help</b>

     <a href="mailto:support@getfuturefunded.com">
      Contact support
     </a>

     <a href="#flagship">Back to top ↑</a>

    </div>

    <div>

     <b>Policies</b><small className="hf3-policy">Drafts for review</small>

     <a href="https://getfuturefunded.com/privacy">
      Privacy
     </a>

     <a href="https://getfuturefunded.com/terms">
      Terms
     </a>

     <a href="https://getfuturefunded.com/refund-policy">
      Refunds
     </a>

    </div>

   </div>

   <div className="end119">

    © 2026 FutureFunded

    <a
     href="https://getfuturefunded.com/organizer/connect-atx-elite"
     target="_blank"
     rel="noreferrer"
    >
     Connect ATX Elite organizer sign in ↗
    </a>

   </div>

   </footer>

  <dialog ref={mediaDialog} className="r1-media-dialog" aria-label="Expanded team archive" onClose={()=>setMediaOpen(false)}><button type="button" autoFocus onClick={()=>mediaDialog.current.close()}>Close ×</button>{mediaOpen&&<img src={media+photos[photo]} alt={shots[photo]}/>}</dialog>
  <dialog
   ref={dialog}
   aria-label={"Organizer Studio · "+org}
   onClose={()=>{
    opener.current?.focus({preventScroll:true})
    opener.current=null
   }}
  >

   <div className="bar">

    <b>{draft.name || example.name} · {draft.priority || example.priority} · Local sample</b>

    <button
     type="button"
     onClick={()=>dialog.current.close()}
    >
     Close ×
    </button>

   </div>

   <Tour
    idPrefix="hf3-"
    key={example.id}
    draft={draft}
    example={example}
    showTrust={false}
    edit={step=>{
     opener.current=null
     dialog.current.close()
     if(atx)selectTeam()
     edit(step)
    }}
   />

  </dialog>

 </div>
}
