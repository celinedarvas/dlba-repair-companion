(function(){
 try{document.documentElement.dataset.theme=localStorage.getItem('dlba-hub-theme')==='dark'?'dark':'light'}catch{document.documentElement.dataset.theme='light'}
 function mount(){
  if(!/^\/(contractors|legacy|privacy)(\/|$)/.test(location.pathname))return;
  const nav=document.querySelector('.owner-primary-nav')||document.querySelector('.quote-header')||(location.pathname.startsWith('/privacy')?document.querySelector('main'):null);if(!nav)return;
  const existing=nav.querySelector('.hub-theme-toggle');
  const button=existing||document.createElement('button');button.type='button';button.className='hub-theme-toggle';
  function sync(){const dark=document.documentElement.dataset.theme==='dark';button.textContent=dark?'Light mode':'Dark mode';button.setAttribute('aria-pressed',String(dark));button.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode')}
  button.onclick=()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('dlba-hub-theme',next)}catch{}sync()};sync();if(!existing){if(location.pathname.startsWith('/privacy'))nav.prepend(button);else nav.append(button);}
 }
 window.addEventListener('storage',e=>{if(e.key==='dlba-hub-theme'){document.documentElement.dataset.theme=e.newValue==='dark'?'dark':'light';window.dispatchEvent(new Event('hub-theme-change'))}});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(mount,0));else mount();
})();
