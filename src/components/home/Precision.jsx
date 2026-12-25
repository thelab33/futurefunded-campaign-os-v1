'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import './precision.css';

export const materials=[
 ['Heritage Grand','#14283E','#F4F0E5','#C4B395','#E1DCD0','#FFFFFF','#806743'],
 ['Imperial Sapphire','#142640','#F8F9FC','#A0B0C4','#E4EAF2','#FFFFFF','#344D7A'],
 ['Titanium Signature','#25282C','#FAFAF8','#A3ADB5','#DFE4E7','#FFFFFF','#515960'],
 ['Emerald Atelier','#102E26','#F4F1E8','#9BAFA0','#E2E9E1','#FFFFFF','#31564B'],
 ['Bronze Maison','#342A22','#FAF5EC','#B69B7B','#E2D5C5','#FFFFFF','#805B42'],
 ['Aubergine Prestige','#281A30','#F4F0EE','#B9A4B5','#E7DDE5','#FFFFFF','#60495D'],
 ['Porcelain Cobalt','#20243B','#F5F6FC','#7056B5','#DDE2F2','#FFFFFF','#354DB0']
];
const steps=[['identity','Identity','◈'],['story','Story','≡'],['support','Giving','＋'],['review','Review','✓']];
const text=(v,f)=>String(v||'').trim()||f;
const titleOf=d=>text(d.title,'Your campaign title');
const brandOf=d=>text(d.name,'Your organization');

function Brand(){return <a className="p113-brand" href="#top" aria-label="FutureFunded home"><img src="/brand/futurefunded/signature-copper-h04.png" alt="" width="43" height="34"/><span>FutureFunded</span></a>}
function Masthead({direction,request,edit,preview,examples,changeAudience}){
 const [menu,M]=useState(null);const root=useRef(null);
 useEffect(()=>{function close(e){if(e.key==='Escape'||(e.type==='pointerdown'&&!root.current?.contains(e.target)))M(null)}document.addEventListener('keydown',close);document.addEventListener('pointerdown',close);return()=>{document.removeEventListener('keydown',close);document.removeEventListener('pointerdown',close)}},[]);
 const action=fn=>()=>{M(null);fn()};
 return <header className="p113-header" ref={root}><div className="p113-header-inner">
  <Brand/><button className="p113-mobile-nav" aria-expanded={menu==='mobile'} onClick={()=>M(menu==='mobile'?null:'mobile')}>Menu <span>{menu==='mobile'?'−':'+'}</span></button>
  <nav className={'p113-nav '+(menu==='mobile'?'is-open':'')} aria-label="Main navigation">
   <div className="p113-nav-group"><button aria-expanded={menu==='platform'} onClick={()=>M(menu==='platform'?null:'platform')}>Platform <span>⌄</span></button>{menu==='platform'&&<div className="p113-dropdown"><button onClick={action(()=>edit('identity'))}><b>Campaign Studio</b><small>Design your fundraising experience</small></button><button onClick={action(preview)}><b>Supporter experience</b><small>Preview the public campaign</small></button><a href="#inline-organizer-demo" onClick={()=>M(null)}><b>Organizer Studio</b><small>Manage campaigns and contributions</small></a></div>}</div>
   <div className="p113-nav-group"><button aria-expanded={menu==='organizations'} onClick={()=>M(menu==='organizations'?null:'organizations')}>Organizations <span>⌄</span></button>{menu==='organizations'&&<div className="p113-dropdown">{examples.map(e=><button key={e.id} onClick={action(()=>changeAudience(e.id))}>{e.label}</button>)}</div>}</div>
   <a href="#trust" onClick={()=>M(null)}>How it works</a>
  </nav><div className="p113-header-actions"><button className="p113-login" onClick={action(()=>request('Organizer walkthrough'))}>Talk to us</button><button className="p113-button p113-primary" onClick={action(()=>request('Early access'))}>Start fundraising <span>↗</span></button></div>
 </div>{menu==='mobile'&&<div className="p113-mobile-sheet"><button onClick={action(()=>edit('identity'))}>Campaign Studio</button><button onClick={action(preview)}>Supporter experience</button><a href="#inline-organizer-demo" onClick={()=>M(null)}>Organizer Studio</a><div>{examples.map(e=><button key={e.id} onClick={action(()=>changeAudience(e.id))}>{e.label}</button>)}</div><a href="#trust" onClick={()=>M(null)}>How it works</a></div>}</header>
}

function Copy({edit,request,direction}){
 return <div className="p113-copy"><p className="p113-kicker"><span/>FutureFunded / Community fundraising</p><h1 id="hero-title">Your mission.<br/><em>A platform to fund it.</em></h1><p className="p113-lead">Branded fundraising for teams, schools and community organizations.</p><p className="p113-description">Shape your identity, tell your story and bring giving, sponsorship and campaign management together.</p><div className="p113-ctas"><button className="p113-button p113-primary" onClick={()=>edit('identity')}>Explore the platform <span>↗</span></button><button className="p113-button p113-textlink" onClick={()=>request('Early access')}>Start fundraising <span>→</span></button></div></div>
}
function Tenant({example,draft,logo}){return <div className="p113-tenant">{logo||example.logo?.src?<img src={logo||example.logo.src} alt="" />:<span className="p113-tenant-mark" style={{background:draft.color}}>{example.mark||brandOf(draft).slice(0,1)}</span>}<strong>{brandOf(draft)}</strong></div>}
function Photo({example,className='',position}){return <img className={'p113-photo '+className} src={example.image.src} alt={example.image.alt||example.label} style={{objectPosition:position||example.image.objectPosition||'50% 44%'}}/>}

function Phone({example,draft,logo,gift,setGift,preview}){
 return <article className="p113-phone p113-enter-phone" data-r113-motion="phone" data-r113-phone style={{'--campaign':draft.color}} aria-label="Live supporter phone preview">
  <div className="p113-phone-status"><b>9:41</b><i/><span>••• ▰</span></div>
  <div className="p113-phone-scroll"><Tenant example={example} draft={draft} logo={logo}/><div className="p113-phone-picture"><Photo example={example}/></div>
  <div className="p113-phone-content"><div className="p113-phone-category">{example.label}</div><h3 data-r113-title>{titleOf(draft)}</h3><p>{text(draft.story,'Tell supporters what their help makes possible.')}</p><div className="p113-phone-giving"><strong>Choose a contribution</strong><div className="p113-gifts" role="group" aria-label="Phone contribution">{[25,75,150].map((v,i)=><button key={v} aria-pressed={gift===i} onClick={()=>setGift(i)}>${v}</button>)}</div><button className="p113-give" onClick={preview}>Preview ${[25,75,150][gift]||150} gift <span>↗</span></button><small>Sample only · No payment</small></div></div></div>
  <div className="p113-phone-home"/>
 </article>
}

function Inspector({tab,tabSet,example,draft,update,audience,changeAudience,examples,gift,setGift,edit,preview,Giving}){
 return <div className="p113-inspector">
  <div className="p113-inspector-heading"><b>{steps.find(s=>s[0]===tab)?.[1]}</b><span>•••</span></div>
  {tab==='identity'?<><label>Organization<select aria-label="Campaign organization" value={audience} onChange={e=>changeAudience(e.target.value)}>{examples.map(x=><option value={x.id} key={x.id}>{x.label}</option>)}</select></label><label>Campaign name<input aria-label="Campaign name" value={draft.name} onChange={e=>update({name:e.target.value})}/></label><label>Brand color<span className="p113-color"><input type="color" aria-label="Campaign brand color" value={draft.color} onChange={e=>update({color:e.target.value})}/><code>{draft.color.toUpperCase()}</code></span></label></>:tab==='story'?<><label>Headline<input aria-label="Campaign headline" value={draft.title} onChange={e=>update({title:e.target.value})}/></label><label>Story<textarea aria-label="Campaign story" rows={3} value={draft.story} onChange={e=>update({story:e.target.value})}/></label></>:tab==='support'?<div className="p113-auth-giving"><Giving example={example} selected={gift} select={setGift}/></div>:<div className="p113-checks">{[['Organization',draft.name],['Headline',draft.title],['Funding priority',draft.priority]].map(([label,val])=><span key={label}>{text(val,'')?'✓':'○'} {label}</span>)}<button onClick={preview}>Open preview ↗</button></div>}
  <button className="p113-full" onClick={()=>edit(tab)}>Full Studio <span>↗</span></button>
 </div>
}
function Canvas({example,draft,logo,preview,tabSet}){
 return <div className="p113-artboard"><div className="p113-artboard-head"><span>Campaign page</span><span>Desktop · Live</span></div><article className="p113-campaign" style={{'--campaign':draft.color}}><div className="p113-campaign-nav"><Tenant example={example} draft={draft} logo={logo}/><button onClick={preview}>View ↗</button></div><div className="p113-campaign-picture"><Photo example={example}/><div className="p113-image-caption">{example.label}</div></div><div className="p113-campaign-copy"><h3 data-r113-title>{titleOf(draft)}</h3><p>{text(draft.story,'Tell your story.')}</p><span className="p113-campaign-priority">{text(draft.priority,'Funding priority')}</span><button onClick={()=>tabSet('story')}>Edit story ↗</button></div></article></div>
}
function Studio(props){
 const {layout='desktop',tab,tabSet,preview}=props;
 return <article className={'p113-studio p113-enter-studio p113-studio-'+layout} data-r113-motion="studio" aria-label="Interactive Campaign Studio">
 <div className="p113-studio-top"><div className="p113-studio-app"><span className="p113-appmark">F</span><div><strong>Campaign Studio</strong><small>Workspace / Campaign draft</small></div></div><span className="p113-draft"><i/> Session draft</span><button className="p113-preview-btn" onClick={preview}>Preview <span>↗</span></button></div>
 <div className="p113-studio-body"><aside className="p113-studio-rail" aria-label="Campaign editing panels"><span className="p113-rail-label">Campaign</span>{steps.map(([id,n,icon])=><button key={id} aria-pressed={tab===id} onClick={()=>tabSet(id)}><i>{icon}</i><span>{n}</span></button>)}<div className="p113-rail-foot"><span>●</span> Local example</div></aside><Canvas {...props}/><Inspector {...props}/></div>
 <div className="p113-studio-bottom"><span>Changes stay in this session</span><span>100% · Live preview</span></div>
 </article>
}
function EditorialEditor(props){
 const {tab,tabSet,example,draft,preview}=props;
 return <article className="p113-editorial-editor p113-enter-studio" aria-label="Interactive Campaign Studio" data-r113-motion="studio"><div className="p113-editorial-editor-heading"><div className="p113-studio-app"><span className="p113-appmark">F</span><div><strong>Campaign Studio</strong><small>{brandOf(draft)} / Local draft</small></div></div><button className="p113-preview-btn" onClick={preview}>Preview ↗</button></div><div className="p113-editorial-editor-body"><div className="p113-editorial-tabs">{steps.map(([id,n,icon])=><button aria-pressed={tab===id} key={id} onClick={()=>tabSet(id)}><i>{icon}</i>{n}</button>)}</div><Inspector {...props}/></div></article>
}

function shape(kind){
 // Smooth closed path, elliptical material cross section with a slowly twisting frame.
 const path=new THREE.CatmullRomCurve3(Array.from({length:72},(_,i)=>{
  const t=i/72*Math.PI*2;
  if(kind==='aa') return new THREE.Vector3(2.28*Math.cos(t)+.32*Math.cos(3*t),1.33*Math.sin(t)+.42*Math.sin(2*t),.83*Math.sin(2*t+.5));
  if(kind==='z') return new THREE.Vector3(2.05*Math.cos(t),1.12*Math.sin(t),.5*Math.sin(2*t));
  return new THREE.Vector3(2.55*Math.cos(t),1.20*Math.sin(t)+.16*Math.sin(3*t),.69*Math.sin(2*t-.5));
 }),true,'centripetal');
 const n=220,m=32,frame=path.computeFrenetFrames(n,true),points=[],indices=[];
 for(let i=0;i<=n;i++){
  const p=path.getPointAt(i/n),t=i/n*2*Math.PI,angle=.65*Math.sin(2*t)+t;
  const N=frame.normals[i].clone().multiplyScalar(Math.cos(angle)).addScaledVector(frame.binormals[i],Math.sin(angle));
  const B=frame.binormals[i].clone().multiplyScalar(Math.cos(angle)).addScaledVector(frame.normals[i],-Math.sin(angle));
  for(let j=0;j<=m;j++){const a=j/m*Math.PI*2,w=(kind==='aa'?.38:.28)*(1+.28*Math.cos(t*2));const v=p.clone().addScaledVector(N,w*Math.cos(a)).addScaledVector(B,.095*Math.sin(a));points.push(v.x,v.y,v.z);if(i<n&&j<m){let k=i*(m+1)+j;indices.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1)}}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
function Sculpture({direction,metal,run}){
 const host=useRef(null);
 useEffect(()=>{const el=host.current;let renderer,pm,room,env,geo,material,obs,raf,disposed=false;
 const cleanup=()=>{disposed=true;cancelAnimationFrame(raf);obs?.disconnect();geo?.dispose();material?.dispose();env?.dispose();pm?.dispose();room?.dispose();renderer?.dispose();renderer?.domElement.remove()};
 try{
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,50);camera.position.set(0,0,8.6);room=new RoomEnvironment();pm=new THREE.PMREMGenerator(renderer);env=pm.fromScene(room,.045);scene.environment=env.texture;
  geo=shape(direction);material=new THREE.MeshPhysicalMaterial({color:metal,metalness:.88,roughness:.24,clearcoat:1,clearcoatRoughness:.12,anisotropy:.48,side:THREE.DoubleSide});const mesh=new THREE.Mesh(geo,material);scene.add(mesh);scene.add(new THREE.HemisphereLight(0xffffff,0x6d747c,1.35));const light=new THREE.DirectionalLight(0xfff2df,3.2);light.position.set(-4,5,5);scene.add(light);
  const fit=()=>{if(disposed)return;const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=Math.max(7.1,8.1/camera.aspect);camera.updateProjectionMatrix();renderer.render(scene,camera)};obs=new ResizeObserver(fit);obs.observe(el);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;let start;function tick(now){if(disposed)return;start??=now;const p=reduce?1:Math.min(1,(now-start)/2100),e=1-Math.pow(1-p,3);mesh.rotation.set(.30+.45*(1-e),-.22+.85*(1-e),direction==='aa'?-.24:.14);mesh.scale.setScalar((direction==='z'?1.05:1.92)*(.90+.1*e));renderer.render(scene,camera);if(p<1)raf=requestAnimationFrame(tick);else el.dataset.motionState='settled'};el.dataset.webgl='ready';fit();raf=requestAnimationFrame(tick);
 }catch(err){cleanup();el.dataset.webgl='fallback';el.dataset.motionState='settled';return}
 return cleanup;
 },[direction,metal,run]);
 return <div ref={host} className="p113-sculpture" aria-hidden="true" data-r113-sculpture><div className="p113-sculpture-fallback"/></div>
}

function GallerySelector({examples,audience,changeAudience}){return <div className="p113-gallery" aria-label="Choose a campaign example">{examples.filter(x=>x.id!==audience).slice(0,3).map(x=><button key={x.id} onClick={()=>changeAudience(x.id)}><Photo example={x}/><span>{x.label} <b>↗</b></span></button>)}</div>}
function Review({direction,palette,P,R,photo,PPhoto}){return <details className="p113-review"><summary>Creative review</summary><div><label>Material system<select aria-label="Material system" value={palette} onChange={e=>P(+e.target.value)}>{materials.map((p,i)=><option value={i} key={p[0]}>{p[0]}</option>)}</select></label><label>Photo focal point<input type="range" min="15" max="85" value={photo} onChange={e=>PPhoto(+e.target.value)}/></label><button onClick={()=>R(x=>x+1)}>Replay entrance ↻</button><a href={'/mastercraft/'+direction}>Original study ↗</a><a href="/precision">Review board ↗</a></div></details>}
export default function Precision(props){
 const {direction='y',example,draft,edit,request}=props;
 const [palette,P]=useState(direction==='y'?2:direction==='z'?0:3),[tab,tabSet]=useState('identity'),[run,R]=useState(0),[review,setReview]=useState(false),[photo,PPhoto]=useState(44);
 useEffect(()=>{const query=new URLSearchParams(location.search);setReview(query.get('review')==='1');try{const stored=localStorage.getItem('ff113-material-'+direction);if(stored!==null&&Number.isInteger(+stored)&&+stored>=0&&+stored<materials.length)P(+stored)}catch{}},[direction]);
 function changePalette(i){P(i);try{localStorage.setItem('ff113-material-'+direction,String(i))}catch{}}
 const [name,ink,paper,metal,stone,white,accent]=materials[palette];
 const examplePhoto={...example,image:{...example.image,objectPosition:'50% '+photo+'%'}};
 const shared={...props,example:examplePhoto,tab,tabSet};
 return <section className={'p113 p113-'+direction} data-r113-hero={direction} id="masthead" tabIndex={-1} aria-labelledby="hero-title" style={{'--p-ink':ink,'--p-paper':paper,'--p-metal':metal,'--p-stone':stone,'--p-white':white,'--p-accent':accent}}>
  <Masthead {...props}/>
  <div className="p113-arrival" key={run} data-r113-arrival>
  {direction==='y'?<><Copy {...props}/><div className="p113-exhibition"><div className="p113-floor"/><Sculpture direction={direction} metal={metal} run={run}/><div className="p113-y-product"><Studio {...shared}/><Phone {...shared}/></div><div className="p113-stage-note"><span>Campaign Studio</span><span>One connected supporter experience</span></div></div></>:
  direction==='z'?<div className="p113-editorial-stage"><div className="p113-editorial-text"><div className="p113-z-sculpture"><Sculpture direction={direction} metal={metal} run={run}/></div><Copy {...props}/><GallerySelector {...shared}/></div><div className="p113-editorial-visual"><figure className="p113-editorial-photo" data-r113-motion="photo"><Photo example={examplePhoto}/><figcaption><span>{example.label}</span><strong>{titleOf(draft)}</strong></figcaption></figure><div className="p113-z-product"><EditorialEditor {...shared}/><Phone {...shared}/></div></div></div>:
  <div className="p113-living-stage"><Sculpture direction={direction} metal={metal} run={run}/><div className="p113-living-heading"><Copy {...props}/><div className="p113-living-image" data-r113-motion="photo"><Photo example={examplePhoto}/><div><span>{example.label}</span><strong>{brandOf(draft)}</strong></div></div></div><div className="p113-living-product"><Studio {...shared} layout="living"/><Phone {...shared}/></div><div className="p113-stage-note"><span>Design the campaign.</span><span>Connect the people behind it.</span></div></div>}
  </div>
  {review&&<Review direction={direction} palette={palette} P={changePalette} R={R} photo={photo} PPhoto={PPhoto}/>}
 </section>
}

