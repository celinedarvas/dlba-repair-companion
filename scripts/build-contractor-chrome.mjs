import {savedMenuShell} from '../public/saved-menu-shell.mjs';
import {mapIcon} from '../public/map-icons.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {contractorChrome} from '../public/contractor-chrome.mjs';
for(const [path,stage] of [['../public/contractors/index.html','directory'],['../public/legacy/index.html','quote']]){
 const url=new URL(path,import.meta.url);let html=await readFile(url,'utf8');
 const existing=/<!-- contractor-chrome:start -->[\s\S]*?<!-- contractor-chrome:end -->/;
 const original=/<nav class="hub-nav"[^>]*>[\s\S]*?<\/nav>/;
 if(!existing.test(html)&&!original.test(html))throw Error('Missing contractor navigation in '+path);
 html=html.replace(existing.test(html)?existing:original,contractorChrome(stage));
 html=html.replace(/<nav class="companion-steps[^"]*"[^>]*>[\s\S]*?<\/nav>/, '<nav class="companion-steps saved-stage-nav saved-shortcuts"'+(stage==='directory'?' id="directoryShortcuts"':'')+' aria-label="Saved work">'+savedMenuShell()+'</nav>');
 html=html.replace(/<span>🏠 DLBA sample property<\/span><span>🔧 Contractor office<\/span><span>📍 My house<\/span>/, '<span>'+mapIcon('property')+'DLBA sample property</span><span>'+mapIcon('business')+'Contractor office</span><span>'+mapIcon('home')+'My house</span>');
 await writeFile(url,html);
}
