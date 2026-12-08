const el=id=>document.getElementById(id);
async function send(path,body,method='POST'){const response=await fetch(path,{method,headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const result=await response.json();if(!response.ok)throw Error(result.error||'Could not update access.');return result;}
async function load(){
 try{
 const response=await fetch('/api/owner-login');const owner=await response.json();if(!response.ok)throw Error(owner.error);
 el('ownerLogin').hidden=owner.loggedIn;el('sampleCredentials').hidden=owner.loggedIn;el('ownerLinks').hidden=!owner.loggedIn;
 if(owner.loggedIn){el('status').textContent=owner.demo?'You are logged in as a sample DLBA property owner.':'You are logged in as a DLBA property owner.';el('ownerWelcome').textContent=owner.demo?'Sample mode: explore a fictional owner review. Real homeowner information stays private, and this mode cannot post to the live directory.':'Your owner ID was issued for this property. You can now access the owner community.';}
 }catch(error){el('status').textContent=error.message;}
}
el('fillSample').onclick=()=>{el('ownerId').value='DLBA-DEMO-2026';el('propertyAddress').value='123 Demo Street, Detroit, MI 48200';el('ownerId').focus();};
el('ownerLogin').onsubmit=async event=>{event.preventDefault();const button=event.currentTarget.querySelector('button');button.disabled=true;try{await send('/api/owner-login',{ownerId:el('ownerId').value,address:el('propertyAddress').value});await load();el('status').focus();}catch(error){el('status').textContent=error.message;}finally{button.disabled=false;}};
el('logOut').onclick=async()=>{try{await send('/api/owner-login',undefined,'DELETE');el('ownerLogin').reset();el('status').textContent='You are logged out. You can continue browsing with public access.';await load();}catch(error){el('status').textContent=error.message;}};
load();
