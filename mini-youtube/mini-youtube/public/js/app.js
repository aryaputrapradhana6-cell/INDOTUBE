const API='/api';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmtDate=s=>new Date(s).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
async function json(url,opts){const r=await fetch(url,opts);const d=await r.json();if(!r.ok)throw new Error(d.error||'Request gagal');return d}
function videoCard(v){return `<a class="card" href="/watch/${v.id}"><img class="thumb" src="/uploads/videos/${encodeURIComponent(v.filename)}" onerror="this.style.display='none'"><div class="meta"><div class="avatar">${esc((v.display_name||'U')[0])}</div><div><h3>${esc(v.title)}</h3><p>${esc(v.display_name)} · ${Number(v.views).toLocaleString('id-ID')} views<br>${fmtDate(v.created_at)}</p></div></div></a>`}
function photoCard(p){return `<div class="card photo" onclick="openPhoto('/uploads/photos/${encodeURIComponent(p.filename)}')" style="cursor:pointer"><img class="thumb" src="/uploads/photos/${encodeURIComponent(p.filename)}"><div class="meta"><div class="avatar">${esc((p.display_name||'U')[0])}</div><div><h3>${esc(p.title)}</h3><p>${esc(p.display_name)} · ${fmtDate(p.created_at)}</p></div></div></div>`}
async function loadHome(){
 const q=new URLSearchParams(location.search).get('q')||''; const [videos,photos]=await Promise.all([json(`${API}/videos${q?'?q='+encodeURIComponent(q):''}`),json(`${API}/photos${q?'?q='+encodeURIComponent(q):''}`)]);
 document.title=q?`Hasil: ${q} - MiniTube`:'MiniTube';
 const title=document.querySelector('#result-title'); if(title) title.textContent=q?`Hasil pencarian: ${q}`:'Video terbaru';
 const vg=document.querySelector('#video-grid'); vg.innerHTML=videos.length?videos.slice(0,12).map(videoCard).join(''):`<div class="empty">Belum ada video.</div>`;
 const pg=document.querySelector('#photo-grid'); pg.innerHTML=photos.length?photos.slice(0,8).map(photoCard).join(''):`<div class="empty">Belum ada foto.</div>`;
}
function openPhoto(src){document.querySelector('#lightbox img').src=src;document.querySelector('#lightbox').classList.add('open')}
window.openPhoto=openPhoto;
window.addEventListener('DOMContentLoaded',()=>{if(document.querySelector('#video-grid'))loadHome().catch(e=>document.querySelector('#video-grid').innerHTML=`<div class="empty">${esc(e.message)}</div>`);const lb=document.querySelector('#lightbox');if(lb)lb.addEventListener('click',e=>{if(e.target===lb)lb.classList.remove('open')})});
