import {contractorTabs,contractorStage} from './contractor-navigation.mjs';
import {mountToolSearch} from './tool-search.mjs';
const links=[['Overview','/'],['My House','/my-house/'],['My Budget','/my-budget/'],['Contractor Hub','/contractor-hub/'],['Resource Hub','/resource-hub/']];
function mount(){
 const old=document.querySelector('.hub-nav');if(!old||document.querySelector('.owner-primary-nav'))return;
 const nav=document.createElement('nav');nav.className='owner-primary-nav';nav.setAttribute('aria-label','Property Owner Hub');
 for(const [label,href] of links){const a=document.createElement('a');a.textContent=label;a.href=href;if(label==='Contractor Hub'&&!location.pathname.startsWith('/privacy'))a.setAttribute('aria-current','page');nav.append(a);}
 const login=document.createElement('a');login.href='/privacy/#owner-login';login.textContent='DLBA owner login';login.className='owner-login-link';nav.append(login);old.before(nav);old.classList.add('owner-subnav');
}
if(['/contractors/','/legacy/','/privacy/'].some(p=>location.pathname.startsWith(p)))mount();


if(['/contractors/','/legacy/','/privacy/'].some(p=>location.pathname.startsWith(p))){let host=document.querySelector('.hub-search-host');if(!host){host=document.createElement('div');host.className='hub-search-host';const nav=document.querySelector('.owner-primary-nav');if(nav)nav.after(host);else document.querySelector('main')?.before(host);}mountToolSearch(host);}

// Normalize the static tools without replacing anchors that own quote-stage handlers.
function syncContractorTabs(){
 const nav=document.querySelector('.contractor-shell .hub-nav');if(!nav)return;
 const active=contractorStage(location.pathname,location.hash,location.search);
 for(const item of contractorTabs){const link=[...nav.querySelectorAll('a')].find(a=>a.textContent.trim()===item.label);if(!link)continue;
 if(!link.search)link.setAttribute('href',item.href);
 if(item.key===active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 }
}
if(location.pathname.startsWith('/contractors')||location.pathname.startsWith('/legacy')){syncContractorTabs();window.addEventListener('hashchange',syncContractorTabs);window.addEventListener('repair-stage-changed',syncContractorTabs);window.addEventListener('popstate',syncContractorTabs);}

// Measure the actual navigation stack so content and the budget toolbar clear it.
const stickyNav=document.querySelector('.hub-sticky-nav');
if(stickyNav){
 const measure=()=>document.documentElement.style.setProperty('--hub-sticky-nav-height',`${stickyNav.getBoundingClientRect().height}px`);
 measure();new ResizeObserver(measure).observe(stickyNav);
 const header=document.querySelector('.quote-header');
 if(header){
  const setPinned=()=>stickyNav.toggleAttribute('data-pinned',header.getBoundingClientRect().bottom<=0);
  setPinned();new IntersectionObserver(setPinned,{threshold:0}).observe(header);
 }

}
