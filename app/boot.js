'use strict';
/* Loads the web player into another page (for example a Blogger blog served over http). */
(async()=>{const base=document.currentScript.src.replace(/[^/]*$/,'');
 /* http playlists only work on an http page. Try once; the mark stops a loop if the browser upgrades back to https. */
 if(location.protocol==='https:'&&location.hash!=='#h'){location.replace('http://'+location.host+location.pathname+location.search+'#h');return}
 try{const r=await fetch(base+'index.html');if(!r.ok)throw 0;
  const d=new DOMParser().parseFromString(await r.text(),'text/html');
  document.querySelectorAll('style,link[rel=stylesheet]').forEach(e=>e.remove());
  document.head.append(d.querySelector('style'));
  d.querySelectorAll('script').forEach(e=>e.remove());
  d.querySelector('a[href="../"]').href=base+'../';
  document.body.replaceChildren(...d.body.childNodes);
  const s=document.createElement('script');s.src=base+'app.js';s.dataset.base=base;document.body.append(s);
 }catch(e){document.body.textContent='Movi IPTV yüklenemedi. Sayfayı yenileyin.'}})();
