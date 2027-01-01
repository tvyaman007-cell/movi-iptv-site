'use strict';
const T={tr:{protoOk:'Bağlantı: http ✓ (http listeler açılır)',protoBad:'Bağlantı: https ✗ — tarayıcı adresi https’e çevirdi, http listeler açılmaz.',upgraded:'Tarayıcı sayfayı https yaptı. iPhone Ayarlar → Uygulamalar → Safari bölümünde güvenli olmayan bağlantı uyarısını kapatın, sonra adresi http:// ile yeniden açın.',vlc:'▶ VLC’de aç',getvlc:'VLC’yi indir (ücretsiz)',dl:'1. Listeyi indir',httpHelp:'Sunucunuz http kullanıyor. Önce “Listeyi indir”e dokunup dosyayı kaydedin, sonra aşağıdan o dosyayı seçin. Yayınlar ücretsiz VLC uygulamasında açılır.',vlcNeed:'Bu yayın http. VLC ile açın.',m3u:'M3U listesi ekle',load:'Yükle',file:'Adres açılmazsa listeyi dosya olarak seç:',demo:'Test listesi',wipe:'Verileri sil',legal:'Movi IPTV yalnızca bir oynatıcıdır; içerik sağlamaz. Yalnızca izleme hakkınız olan listeleri ekleyin. Liste ve şifreler cihazınızda kalır.',
install:'📲 iPhone’a kurmak için: Safari’de Paylaş düğmesi → “Ana Ekrana Ekle”.',live:'Canlı TV',movie:'Filmler',series:'Diziler',fav:'Favoriler',all:'Tüm kategoriler',search:'Ara…',more:'Daha fazla',close:'Kapat',full:'Tam ekran',setup:'Listem',busy:'Yükleniyor…',
empty:'Listede yayın bulunamadı.',net:'Açılamadı. Sunucu tarayıcıdan erişime izin vermiyor olabilir. M3U için listeyi dosya olarak seçmeyi deneyin.',http:'Bu adres http. Tarayıcı güvenlik nedeniyle engeller; https adresi gerekir.',play:'Bu yayın tarayıcıda oynatılamadı (biçim desteklenmiyor veya sunucu engelliyor).',confirm:'Tüm liste ve favoriler silinsin mi?',none:'Sonuç yok.'},
en:{protoOk:'Connection: http ✓ (http playlists work)',protoBad:'Connection: https ✗ — the browser switched to https, http playlists will not open.',upgraded:'The browser switched the page to https. In iPhone Settings → Apps → Safari turn off the insecure connection warning, then reopen the address with http://.',vlc:'▶ Open in VLC',getvlc:'Get VLC (free)',dl:'1. Download playlist',httpHelp:'Your server uses http. Tap “Download playlist” and save the file, then choose that file below. Streams open in the free VLC app.',vlcNeed:'This stream is http. Open it in VLC.',m3u:'Add an M3U playlist',load:'Load',file:'If the address fails, choose the playlist as a file:',demo:'Test playlist',wipe:'Delete data',legal:'Movi IPTV is only a player and provides no content. Add only playlists you have the right to watch. Playlists and passwords stay on your device.',
install:'📲 To install on iPhone: in Safari tap Share → “Add to Home Screen”.',live:'Live TV',movie:'Movies',series:'Series',fav:'Favourites',all:'All categories',search:'Search…',more:'Show more',close:'Close',full:'Full screen',setup:'My list',busy:'Loading…',
empty:'No streams found in the playlist.',net:'Could not load. The server may not allow browser access. For M3U, try choosing the playlist as a file.',http:'This is an http address. The browser blocks it for security; an https address is needed.',play:'This stream could not be played in the browser (unsupported format or blocked by server).',confirm:'Delete all playlists and favourites?',none:'No results.'}};
const $=id=>document.getElementById(id);
/* Set when boot.js embeds the player in another site. */
const BASE=document.currentScript.dataset.base||'';
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let lang=get('lang',(navigator.language||'tr').startsWith('tr')?'tr':'en'),items=[],favs=new Set(get('favs',[])),tab='live',limit=100,back=null,xt=null;
const t=k=>T[lang][k];
const msg=s=>{$('msg').textContent=s||''};

/* The playlist can be many MB, so it goes to IndexedDB rather than localStorage. */
function db(mode,fn){return new Promise((ok,no)=>{const o=indexedDB.open('movi',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onerror=()=>no(o.error);
 o.onsuccess=()=>{const x=o.result.transaction('s',mode),r=fn(x.objectStore('s'));x.oncomplete=()=>{o.result.close();ok(r.result)};x.onerror=()=>no(x.error)}})}
const save=()=>db('readwrite',s=>s.put({items,xt},'list')).catch(()=>{});

function parse(text){const out=[];let cur=null;
 for(let line of text.split(/\r?\n/)){line=line.trim();if(!line)continue;
  if(line.startsWith('#EXTINF')){const a=k=>(line.match(new RegExp(k+'="([^"]*)"'))||[])[1]||'';
   const rest=line.replace(/[\w-]+="[^"]*"/g,'');cur={name:rest.slice(rest.indexOf(',')+1).trim()||a('tvg-name')||'?',logo:a('tvg-logo'),group:a('group-title')}}
  else if(line.startsWith('#EXTGRP:')&&cur){cur.group=cur.group||line.slice(8).trim()}
  else if(!line.startsWith('#')){if(cur&&/^https?:\/\//i.test(line)){cur.url=line;
    cur.type=/\/series\//i.test(line)||/S\d{1,2}\s?E\d{1,3}/i.test(cur.name)?'series':/\/movie\/|\.(mp4|mkv|avi|mov)(\?|$)/i.test(line)?'movie':'live';out.push(cur)}cur=null}}
 return out}

/* An https page may not read http addresses, so try the same server over https first. */
const blocked=u=>location.protocol==='https:'&&/^http:/i.test(u);
async function text(url){
 if(blocked(url)){try{const s=await fetch(url.replace(/^http:/i,'https:'));if(s.ok)return await s.text()}catch(e){}throw new Error('http')}
 const r=await fetch(url);if(!r.ok)throw new Error('net');return r.text()}

function done(list,x){if(!list.length){msg(t('empty'));return}items=list;xt=x;back=null;save();tab=['live','movie','series'].find(k=>list.some(i=>i.type===k))||'live';msg('');show('browse')}
const fail=e=>msg(t(e.message==='http'?'http':'net'));
function help(url){
 if(BASE&&location.protocol==='https:'){msg(t('upgraded'));scrollTo(0,0);return}
 msg('');$('dl').href=url;$('help').hidden=false;scrollTo(0,0)}

async function loadUrl(u){msg(t('busy'));$('help').hidden=true;try{done(parse(await text(u)),null)}catch(e){e.message==='http'?help(u):fail(e)}}

async function loadXtream(){const host=$('host').value.trim().replace(/\/+$/,''),u=encodeURIComponent($('user').value.trim()),p=encodeURIComponent($('pass').value.trim());
 if(!host||!u||!p)return;msg(t('busy'));$('help').hidden=true;
 if(!/^https?:\/\//i.test(host))return msg(t('net'));
 const plain=host;let base=host;
 if(blocked(base)){base=base.replace(/^http:/i,'https:');try{await text(`${base}/player_api.php?username=${u}&password=${p}`)}catch(e){return help(`${plain}/get.php?username=${u}&password=${p}&type=m3u_plus&output=m3u8`)}}
 try{const host=base,x={host,u,p},api=async a=>JSON.parse(await text(`${host}/player_api.php?username=${u}&password=${p}&action=${a}`)),out=[];
  for(const [type,cats,streams] of [['live','get_live_categories','get_live_streams'],['movie','get_vod_categories','get_vod_streams'],['series','get_series_categories','get_series']]){
   const names=new Map((await api(cats)).map(c=>[String(c.category_id),c.category_name]));
   for(const s of await api(streams)){const it={type,name:String(s.name||'?'),logo:s.stream_icon||s.cover||'',group:names.get(String(s.category_id))||''};
    if(type==='series')it.sid=s.series_id;else it.url=type==='live'?`${host}/live/${u}/${p}/${s.stream_id}.m3u8`:`${host}/movie/${u}/${p}/${s.stream_id}.${s.container_extension||'mp4'}`;
    out.push(it)}}
  done(out,x)}catch(e){fail(e)}}

async function episodes(it){msg(t('busy'));
 try{const d=JSON.parse(await text(`${xt.host}/player_api.php?username=${xt.u}&password=${xt.p}&action=get_series_info&series_id=${encodeURIComponent(it.sid)}`));
  back={title:it.name,list:Object.values(d.episodes||{}).flat().map(e=>({type:'series',name:String(e.title||it.name),logo:it.logo,group:'',url:`${xt.host}/series/${xt.u}/${xt.p}/${e.id}.${e.container_extension||'mp4'}`}))};
  msg('');limit=100;render()}catch(e){fail(e)}}

let hls=null;
function stop(){const v=$('video');if(hls){hls.destroy();hls=null}v.pause();v.removeAttribute('src');v.load()}
function play(it){
 if(it.sid!==undefined){episodes(it);return}
 stop();msg('');$('player').hidden=false;$('now').textContent=it.name;const v=$('video');
 $('vlc').href='vlc-x-callback://x-callback-url/stream?url='+encodeURIComponent(it.url);
 v.hidden=$('full').hidden=blocked(it.url);
 if(blocked(it.url)){msg(t('vlcNeed'));scrollTo(0,0);return}
 const isHls=/\.m3u8(\?|$)/i.test(it.url),native=v.canPlayType('application/vnd.apple.mpegurl');
 if(isHls&&!native){const go=()=>{if(window.Hls&&Hls.isSupported()){hls=new Hls();hls.on(Hls.Events.ERROR,(e,d)=>{if(d.fatal)msg(t('play'))});hls.loadSource(it.url);hls.attachMedia(v)}else msg(t('play'))};
  if(window.Hls)go();else{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.light.min.js';s.onload=go;s.onerror=()=>msg(t('play'));document.head.append(s)}}
 else{v.src=it.url}
 v.play().catch(()=>{});scrollTo(0,0)}

const key=i=>i.url||'series:'+i.sid;
function filtered(){if(back)return back.list;const q=$('search').value.trim().toLocaleLowerCase(lang),g=$('group').value;
 return items.filter(i=>(tab==='fav'?favs.has(key(i)):i.type===tab||q)&&(!g||i.group===g)&&(!q||i.name.toLocaleLowerCase(lang).includes(q)))}

function tabs(){$('tabs').replaceChildren(...['live','movie','series','fav'].map(k=>{const b=document.createElement('button');b.textContent=k==='fav'?'★':t(k);b.title=t(k);b.className=k===tab?'on':'';
 b.onclick=()=>{tab=k;back=null;limit=100;$('search').value='';tabs();groups();render()};return b}))}
function groups(){const g=[...new Set(items.filter(i=>tab==='fav'?favs.has(key(i)):i.type===tab).map(i=>i.group).filter(Boolean))];
 $('group').replaceChildren(new Option(t('all'),''),...g.map(n=>new Option(n,n)))}
function render(){const all=filtered(),box=$('list');box.replaceChildren();
 if(back){const b=document.createElement('button');b.textContent='← '+back.title;b.onclick=()=>{back=null;render()};box.append(b)}
 if(!all.length){const p=document.createElement('p');p.className='note';p.textContent=t('none');box.append(p)}
 for(const it of all.slice(0,limit)){const d=document.createElement('div');d.className='item';
  let pic=document.createElement('i');if(/^https:/i.test(it.logo)){pic=document.createElement('img');pic.loading='lazy';pic.alt='';pic.src=it.logo;pic.onerror=()=>pic.style.visibility='hidden'}
  const n=document.createElement('span');n.textContent=it.name;const f=document.createElement('button');f.textContent=favs.has(key(it))?'★':'☆';
  f.onclick=e=>{e.stopPropagation();const k=key(it);favs.has(k)?favs.delete(k):favs.add(k);set('favs',[...favs]);render()};
  d.onclick=()=>play(it);d.append(pic,n,f);box.append(d)}
 $('more').hidden=all.length<=limit}

function show(w){$('add').hidden=w!=='add';$('browse').hidden=w!=='browse';if(w==='browse'){limit=100;$('search').value='';tabs();groups();render()}}
function words(){document.documentElement.lang=lang;document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));
 $('lang').textContent=lang==='tr'?'EN':'TR';$('setup').textContent=t('setup');$('close').textContent=t('close');$('full').textContent=t('full');$('more').textContent=t('more');$('search').placeholder=t('search');
 $('proto').textContent=BASE?t(location.protocol==='https:'?'protoBad':'protoOk'):'';
 const standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;$('install').textContent=standalone?'':t('install')}

$('lang').onclick=()=>{lang=lang==='tr'?'en':'tr';set('lang',lang);words();msg('');if(!$('browse').hidden){tabs();groups();render()}};
$('setup').onclick=()=>{msg('');show($('add').hidden||!items.length?'add':'browse')};
$('loadUrl').onclick=()=>{const u=$('url').value.trim();if(u)loadUrl(u)};
$('demo').onclick=()=>loadUrl(BASE+'../test.m3u');
$('file').onchange=$('file2').onchange=async e=>{const f=e.target.files[0];if(f){msg(t('busy'));const l=parse(await f.text());if(l.length)$('help').hidden=true;done(l,null);e.target.value=''}};
$('loadX').onclick=loadXtream;
$('wipe').onclick=()=>{if(!confirm(t('confirm')))return;items=[];xt=null;favs.clear();set('favs',[]);db('readwrite',s=>s.delete('list')).catch(()=>{});['url','host','user','pass'].forEach(i=>$(i).value='');stop();$('player').hidden=true;msg('')};
$('search').oninput=()=>{back=null;limit=100;render()};
$('group').onchange=()=>{back=null;limit=100;render()};
$('more').onclick=()=>{limit+=100;render()};
$('close').onclick=()=>{stop();$('player').hidden=true};
$('full').onclick=()=>{const v=$('video');(v.requestFullscreen||v.webkitEnterFullscreen||(()=>{})).call(v)};
$('video').onerror=()=>{if($('video').getAttribute('src'))msg(t('play'))};
words();
db('readonly',s=>s.get('list')).then(d=>{if(d&&d.items&&d.items.length){items=d.items;xt=d.xt;show('browse')}}).catch(()=>{});
if(!BASE&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
