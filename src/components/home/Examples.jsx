import {EXAMPLES as base, QUESTIONS as common} from "./HomeSignatureData";
const by=id=>base.find(x=>x.id===id);
export const EXAMPLES=[
 {...by("school"),partner:"Learning Partner"},
 {...by("nonprofit"),partner:"Community Partner"},
 {...by("community"),label:"Churches & faith",name:"Open Door Church",title:"Pull up a chair at our table.",story:"Our volunteers grow produce for a weekly supper where neighbors can share a meal and meet someone new.",priority:"Community suppers and garden supplies",partner:"Supper Partner"},
 {...by("teams"),label:"Teams & clubs"},
 {id:"civic",label:"Civic & government",name:"Willow Creek Parks",title:"Make our park more welcoming.",story:"Help the parks program add shade trees and accessible paths so more neighbors can spend time outdoors.",priority:"Shade trees and accessible paths",color:"#17634d",image:{src:"/media/futurefunded/civic-1212.webp",alt:"Illustration of volunteers planting a tree near a public path",objectPosition:"50% 48%"},mark:"W",partner:"Park Partner"},
 {id:"arts",label:"Arts & culture",name:"Juniper Arts Collective",title:"Open the studio to every artist.",story:"Help young artists try new materials, work alongside local mentors and show their pieces at a neighborhood exhibition.",priority:"Open studio workshops and exhibitions",color:"#783451",image:{src:"/media/futurefunded/arts-1212.webp",alt:"Illustration of a community pottery workshop",objectPosition:"50% 44%"},mark:"J",partner:"Studio Partner"}
];
export const QUESTIONS=[
 ["Who can use FutureFunded?","Schools, PTAs, nonprofits, churches, sports teams, clubs, artists and civic programs can explore the same tools. If your organization works differently, bring your project to a walkthrough."],
 ["Can a public agency use the platform?","The government example is a planning demo. Before launch, confirm who can accept funds, what approvals are needed and how your agency handles reporting and accessibility. A demo does not authorize collections."],
 ...common.slice(1)
];
export const profiles={
 school:["Learning materials",["Art supplies","Classroom books","Science kits"],"Inside the classroom","A table full of brushes and paints gives students room to experiment. This month, families can see the finished work at our school exhibition.","School fair"],
 nonprofit:["Food access",["Fresh produce","Pantry staples","A neighborhood meal"],"A week at the pantry","Volunteers are packing fresh produce alongside pantry staples. Our next collection will focus on ingredients that neighbors have requested.","Volunteer day"],
 community:["Community suppers",["Garden seeds","Supper ingredients","Kitchen equipment"],"An invitation to supper","Our garden volunteers are bringing the first harvest to the kitchen. Come share a meal or help set the tables for our neighbors.","Sunday bulletin"],
 teams:["Season expenses",["Water and snacks","Game-day meals","Practice court rentals"],"What gym time means","A shared practice court gives every player time to develop. Covering court costs helps families keep their athletes on the team.","Tournament flyer"],
 civic:["Public spaces",["Hand tools","Native plants","Young shade trees"],"An accessible park","The proposed park layout includes new trees and wider paths. Residents can review the plans at our next public meeting.","Community meeting"],
 arts:["Workshops",["Clay and tools","Glazes and firing","A studio workshop"],"Inside the open studio","Young artists are choosing work for the neighborhood exhibition. Our next workshop covers framing and hanging their pieces.","Exhibition poster"]
};
