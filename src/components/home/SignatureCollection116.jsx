
export const collection116=[
 {
  id:"school",
  match:"school|education|pta",
  sector:"Schools & PTAs",
  name:"Rivermere School",
  headline:"Make room for every learner.",
  story:"Help students discover what they can create.",
  priority:"Learning materials",
  color:"#3156A5",
  paper:"#EDF2FC",
  type:"sans",
  mark:"R"
 },
 {
  id:"nonprofit",
  match:"nonprofit|non-profit|garden",
  sector:"Nonprofits",
  name:"Neighborhood Collective",
  headline:"More neighbors at the table.",
  story:"Bring fresh food and shared resources to more families.",
  priority:"Food access and meals",
  color:"#195B45",
  paper:"#EDF3EA",
  type:"serif",
  mark:"N"
 },
 {
  id:"community",
  match:"faith|church|community",
  sector:"Churches & faith",
  name:"Gather Community",
  headline:"Make belonging possible.",
  story:"Help neighbors find support, connection and care.",
  priority:"Community outreach",
  color:"#79513B",
  paper:"#F6EFE6",
  type:"serif",
  mark:"G"
 },
 {
  id:"teams",
  match:"team|athlet|sport|club",
  sector:"Teams & clubs",
  name:"Connect ATX Elite",
  headline:"Fuel the season. Back every athlete.",
  story:"Help Austin athletes stay in the game.",
  priority:"Practice court rentals",
  color:"#AD490E",
  paper:"#F7F1EA",
  type:"sans",
  mark:"C"
 },
 {
  id:"civic",
  match:"civic|government|public",
  sector:"Civic & government",
  name:"Common Ground",
  headline:"Build a better place to gather.",
  story:"Create welcoming spaces for the whole neighborhood.",
  priority:"Public spaces",
  color:"#245477",
  paper:"#EBF2F5",
  type:"sans",
  mark:"C"
 },
 {
  id:"arts",
  match:"art|culture|creative",
  sector:"Arts & culture",
  name:"Juniper Arts Collective",
  headline:"Open the studio to every artist.",
  story:"Make creative workshops available to more people.",
  priority:"Materials and workshops",
  color:"#773748",
  paper:"#F7ECEC",
  type:"serif",
  mark:"J"
 }
];

export const editions116=[
 {
  number:2,
  name:"Maison Collective",
  sector:"school",
  copy:1,font:2,palette:2,motion:1,
  caption:"A collective experience"
 },
 {
  number:3,
  name:"The Pursuit",
  sector:"teams",
  copy:2,font:1,palette:5,motion:2,
  caption:"Ambition in motion"
 },
 {
  number:4,
  name:"Signature Atelier",
  sector:"arts",
  copy:0,font:0,palette:1,motion:3,
  caption:"The art of giving"
 },
 {
  number:5,
  name:"Architectural Uplift",
  sector:"civic",
  copy:4,font:4,palette:4,motion:4,
  caption:"Designed around your identity"
 },
 {
  number:6,
  name:"Living Platform",
  sector:"nonprofit",
  copy:5,font:7,palette:0,motion:9,
  caption:"One platform. Every mission."
 }
];

export function resolve116(examples){
 return collection116.map((item,index)=>{
  const exact=examples.find(x=>x.id===item.id);
  const match=examples.find(x=>
   new RegExp(item.match,"i").test(
    [x.id,x.label].join(" ")
   )
  );

  const found=exact||match;

  return {
   ...item,
   source:found||null,
   image:found?.image?.src||found?.image||"",
   alt:found?.image?.alt||item.sector,
   originalId:found?.id||null
  };
 });
}
