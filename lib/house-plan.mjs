export const houseProfile={address:'14191 Rochelle',neighborhood:'Mapleridge',city:'Detroit',zip:'48205',district:'4',photo:'/house-rochelle.webp',grade:'B',sqft:1420};
export const houseEstimates=[
 {area:'Roof & exterior',low:3000,high:5000,note:'Targeted roof and weather-exposure repairs'},
 {area:'Electrical & lighting',low:2000,high:4000,note:'Prioritize the lower-scoring wiring and lighting'},
 {area:'Plumbing',low:1000,high:2000,note:'Allow for checks and limited repairs; the sample scores plumbing highly'},
 {area:'Heating & cooling',low:2500,high:4500,note:'First-phase allowance for the low-scoring furnace'},
 {area:'Kitchen elements',low:2000,high:3500,note:'Functional repairs to the lower-scoring kitchen elements'},
 {area:'Bathroom',low:1000,high:2000,note:'Fixture and surface repairs in the example'},
 {area:'Walls, windows & other',low:4500,high:10000,note:'Wall and ceiling repairs, windows, and other finishes'}
];
export const scoreGroups=[
 {title:'Exterior',items:[['Element exposure',3],['Overgrowth',4]]},
 {title:'Essential interior',items:[['Whole-house plumbing',5],['Electrical & lighting',3],['Kitchen elements',2],['Furnace',1],['Bathroom fixtures',3]]},
 {title:'Additional interior',items:[['Roof',4],['Walls & ceiling',2],['Electrical condition',2],['Foundation',5],['Windows',3]]}
];
export const phaseNames=['Must-do systems','Other repairs','Later updates'];
export const houseRange=()=>houseEstimates.reduce((s,r)=>({low:s.low+r.low,high:s.high+r.high}),{low:0,high:0});
export const conditionScore=()=>scoreGroups.reduce((n,g)=>n+g.items.reduce((sum,[,score])=>sum+Number(score),0),0);
export function sampleHousePlan(){return {schemaVersion:2,available:15000,buffer:15,grade:'B',sqft:1420,area:'East Side',sample:true,savedResources:[],rows:[
 {id:'sample-roof',repair:'Roofing',must:true,phase:1,low:3000,high:5000,chosen:4500,source:'Contractor quote'},
 {id:'sample-plumbing',repair:'Plumbing',must:true,phase:1,low:1000,high:2000,chosen:null,source:'Need a price'},
 {id:'sample-electrical',repair:'Electrical & lighting',must:true,phase:1,low:2000,high:4000,chosen:2800,source:'My House estimate'},
 {id:'sample-furnace',repair:'Furnace & heating',must:true,phase:1,low:2500,high:4500,chosen:3500,source:'My House estimate'},
 {id:'sample-appliances',repair:'Appliances (stove + fridge)',must:false,phase:2,low:1200,high:2600,chosen:1200,source:'Store + labor'}
 ]};}
export function normalizeHousePlan(p){
 const old=p?.sample&&p.available===15000&&p.buffer===15&&p.rows?.length===3&&p.rows.every(r=>({ 'sample-roof':8500,'sample-plumbing':null,'sample-appliances':1200})[r.id]===r.chosen)&&p.rows.some(r=>r.id==='sample-roof'&&r.low===7000&&r.high===20000);
 if(old){const next=sampleHousePlan();return {...next,savedResources:p.savedResources||[]};}
 return {...p,schemaVersion:2,grade:'B',rows:(p.rows||[]).map(r=>({...r,phase:[1,2,3].includes(r.phase)?r.phase:r.must?1:2,source:r.source==='Cost matrix'?'My House estimate':r.source}))};
}
export function budgetTotals(rows,buffer,available){const known=rows.reduce((n,r)=>n+(r.chosen??0),0);const reserve=known*buffer/100;return {known,reserve,remaining:available-known-reserve,missing:rows.filter(r=>r.chosen===null).length};}
