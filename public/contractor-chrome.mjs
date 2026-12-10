import {contractorTabs} from './contractor-navigation.mjs';
export const ownerLinks=[['Overview','/'],['My House','/my-house/'],['My Budget','/my-budget/'],['Contractor Hub','/contractor-hub/'],['Resource Hub','/resource-hub/']];
export const searchSummary='<summary><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0"></path></svg><span>Find a tool</span></summary>';
export function contractorChrome(stage){
 const primary='<nav class="owner-primary-nav" aria-label="Property Owner Hub"><a class="hub-nav-brand" href="/" aria-label="Property Owner Hub home"><img src="/dlba-logo.png" alt="Detroit Land Bank Authority" width="72" height="42"></a>'+ownerLinks.map(([label,href])=>`<a href="${href}"${label==='Contractor Hub'?' aria-current="page"':''}>${label}</a>`).join('')+'<a class="owner-login-link" href="/privacy/#owner-login">DLBA owner login</a><button type="button" class="hub-theme-toggle" aria-label="Switch color mode"><span class="theme-label-light">Dark mode</span><span class="theme-label-dark">Light mode</span></button></nav>';
 const search='<div class="hub-search-host"><details class="hub-tool-search">'+searchSummary+'</details></div>';
 const secondary='<nav class="hub-nav owner-subnav" aria-label="Contractor Hub">'+contractorTabs.map(item=>`<a href="${item.href}"${item.key===stage?' aria-current="page"':''}${item.key==='quote'||item.key==='manual'?` data-tab="${item.key}"`:''}>${item.label}</a>`).join('')+'</nav>';
 return '<!-- contractor-chrome:start -->'+'<div class="hub-sticky-nav">'+primary+secondary+'</div>'+search+'<!-- contractor-chrome:end -->';
}
