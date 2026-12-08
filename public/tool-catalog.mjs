export const tools=[
 {title:'My Budget',description:'Plan repair prices, phases, and extra for surprises.',href:'/my-budget/',keywords:'money cost estimate funding gap remaining buffer budget save plan'},
 {title:'My House',description:'Read the sample condition report and repair ranges.',href:'/my-house/',keywords:'property address grade score condition inspection house'},
 {title:'Find a contractor',description:'Filter by trade and compare listings on the map.',href:'/contractors/',keywords:'plumber plumbing electrician electrical heating cooling hvac roofing directory map rating reviews'},
 {title:'Prepare for a call',description:'Describe a repair and prepare questions for a contractor.',href:'/contractor-hub/#prepare',keywords:'photo upload problem call notes utility water sewer'},
 {title:'Review a quote',description:'Understand a quote or compare two before choosing.',href:'/legacy/#quote',keywords:'quote contract price compare upload estimate'},
 {title:'My home records',description:'Open saved repairs, photos, quotes, warranties, and permits.',href:'/legacy/#manual',keywords:'history saved work documents warranty reminder permits records'},
 {title:'Resource Hub',description:'Find local training, materials, and repair support.',href:'/resource-hub/',keywords:'resources training classes supplies materials programs assistance'},
 {title:'DLBA owner login & privacy',description:'Sign in, explore owner access, and see who can view your information.',href:'/privacy/#owner-login',keywords:'login sign in account access verification private privacy owners'}
];
export function findTools(query=''){const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);return tools.filter(t=>words.every(word=>(t.title+' '+t.description+' '+t.keywords).toLowerCase().includes(word)));}
