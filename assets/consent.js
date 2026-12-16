
(() => {
 const id='G-56LG4PES5L', key='aar-stats-v1', box=document.getElementById('aar-stats');
 if(!box || !['aardesigns.co.uk','www.aardesigns.co.uk','tools.aardesigns.co.uk'].includes(location.hostname)) return;
 const tools=location.hostname==='tools.aardesigns.co.uk';
 let running=false, allowed=false;
 function read(){try{return localStorage.getItem(key)}catch{return null}}
 function tag(){window.dataLayer.push(arguments)}
 function apply(choice){
   allowed=choice==='yes';
   window['ga-disable-'+id]=!allowed;
   if(!allowed){
     if(choice==='no') for(const name of ['_ga','_ga_56LG4PES5L']) document.cookie=name+'=; Path=/; Max-Age=0; Secure; SameSite=Lax';
     if(running) location.reload();
     return;
   }
   if(running)return;
   running=true;
   window.dataLayer=window.dataLayer||[];
   tag('js',new Date());
   tag('config',id,{cookie_domain:'none',cookie_expires:15552000,cookie_update:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname,page_referrer:document.referrer.split(/[?#]/)[0]});
   const s=document.createElement('script');
   s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.appendChild(s);
 }
 function show(){box.hidden=false;box.querySelector('button').focus({preventScroll:true})}
 document.querySelectorAll('[data-stats-open]').forEach(el=>el.addEventListener('click',show));
 box.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
   const choice=b.value;
   try{localStorage.setItem(key,choice)}catch{}
   box.hidden=true;apply(choice);
 }));
 const saved=read();apply(saved);box.hidden=!!saved;
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null){apply(read());box.hidden=!read()}});
 window.addEventListener('pageshow',e=>{if(e.persisted)apply(read())});
 if(!tools)return;
 function event(name){if(allowed)tag('event',name)}
 document.addEventListener('click',e=>{
   if(e.target.closest('.coffee-link'))event('coffee_click');
   if(e.target.closest('#csv'))event('csv_export_click');
   if(e.target.closest('button[onclick*="window.print"]'))event('print_click');
 },true);
 document.addEventListener('change',e=>{if(allowed&&e.target.matches('#calc input[type=number],#calc input[type=range]'))event('calculator_change')});
})();
