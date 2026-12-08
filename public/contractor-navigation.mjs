/** One navigation contract for React preparation and the static contractor tools. */
export const contractorTabs = [
 {key:'home',label:'Home',href:'/contractor-hub/'},
 {key:'directory',label:'Find a contractor',href:'/contractors/'},
 {key:'prepare',label:'Prepare for a call',href:'/contractor-hub/#prepare'},
 {key:'quote',label:'Review a quote',href:'/legacy/#quote'},
 {key:'manual',label:'My home records',href:'/legacy/#manual'}
];
export function contractorStage(pathname,hash='',search='') {
 const path=pathname.replace(/\/index\.html$/,'/').replace(/\/$/,'');
 if(path==='/contractors')return 'directory';
 if(path==='/legacy')return hash==='#manual'?'manual':'quote';
 if(path==='/contractor-hub')return hash==='#prepare'||new URLSearchParams(search).has('repair')?'prepare':'home';
 return null;
}
