export function tradeForRepair(name=''){
 if(/plumb|pipe|sink|sewer|bathroom/i.test(name))return 'Plumbing';
 if(/electri|lighting|wiring/i.test(name))return 'Electrical';
 if(/heat|cool|furnace|hvac/i.test(name))return 'Heating and cooling';
 return 'General';
}
export function contractorForRepair(name){return '/contractors/?'+new URLSearchParams({trade:tradeForRepair(name),budgetRepair:name});}
export function addHouseEstimate(rows,item){
 const aliases={'Roof & exterior':'Roofing','Heating & cooling':'Furnace & heating'};
 const repair=aliases[item.area]||item.area;
 if(rows.some(r=>r.repair.toLowerCase()===repair.toLowerCase()))return {rows,added:false,repair};
 return {rows:[...rows,{id:'house-'+repair.toLowerCase().replace(/[^a-z0-9]+/g,'-'),repair,must:/roof|electri|plumb|heating/i.test(repair),phase:/roof|electri|plumb|heating/i.test(repair)?1:2,low:item.low,high:item.high,chosen:null,source:'Need a price'}],added:true,repair};
}
