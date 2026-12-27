/* AromaBar satış katmanı: sepet, ödeme sayfası (test) ve şişe görselleri */
const shopLoad=(k)=>{try{return JSON.parse(localStorage.getItem(k))||[]}catch(e){return []}};
const shopSave=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let shopCart=shopLoad('ab_cart');
function shopKey(item){const c=String(item.Kod).trim()[0];return c==='W'?'w':c==='U'?'u':'m'}
function shopImg(item){return 'img/'+shopKey(item)+'.webp'}
function shopCount(){shopSave('ab_cart',shopCart);const b=document.getElementById('shopCartBtn');if(b)b.textContent='Sepet ('+shopCart.reduce((a,c)=>a+c.n,0)+')'}
function shopAdd(kod){
  const item=catalog.find(p=>p.Kod===kod);if(!item)return;
  const x=shopCart.find(c=>c.kod===kod&&c.ml==='50 ml');
  x?x.n++:shopCart.push({kod,ad:item.Muadil,ml:'50 ml',n:1});
  shopCount();document.querySelectorAll('.modal-backdrop').forEach(m=>m.classList.remove('open','visible','active'));
  document.body.style.overflow='';shopOpen();
}
function shopOpen(){
  let el=document.getElementById('shopPay');
  if(!el){el=document.createElement('div');el.id='shopPay';el.dir='ltr';document.body.appendChild(el)}
  el.innerHTML=`<div class="box"><button data-s="close">← Kokulara dön</button><h2>Ödeme</h2>${shopCart.map((c,i)=>`<div class="line"><span><b>${escapeHtml(c.kod)}</b><br>${escapeHtml(c.ad)}</span><span>
   <select data-i="${i}" aria-label="Boy">${['10 ml','30 ml','50 ml','100 ml'].map(v=>`<option ${v===c.ml?'selected':''}>${v}</option>`).join('')}</select>
   <button data-s="-1" data-i="${i}">−</button> ${c.n} <button data-s="1" data-i="${i}">+</button></span></div>`).join('')||'<p>Sepetiniz boş.</p>'}</div>
  ${shopCart.length?`<form class="box"><input name="ad" placeholder="Ad soyad" required><input name="tel" type="tel" placeholder="Telefon" required><textarea name="adres" placeholder="Teslimat adresi" required></textarea>
   <p>Ödeme yöntemi</p>${['Kredi / banka kartı','Havale / EFT','Kapıda ödeme'].map((v,i)=>`<p><label><input type="radio" name="od" value="${v}" ${i?'':'checked'}> ${v}</label></p>`).join('')}
   <p><small>Test sürümü: ödeme alınmaz, kart bilgisi istenmez.</small></p><button class="go">Test siparişi oluştur</button></form>`:''}`;
}
document.addEventListener('click',e=>{const t=e.target.closest('#shopPay [data-s]');if(!t)return;
  if(t.dataset.s==='close')return document.getElementById('shopPay').remove();
  const c=shopCart[t.dataset.i];c.n+=+t.dataset.s;if(c.n<1)shopCart.splice(t.dataset.i,1);shopCount();shopOpen()});
document.addEventListener('change',e=>{if(e.target.matches('#shopPay select')){shopCart[e.target.dataset.i].ml=e.target.value;shopCount()}});
document.addEventListener('submit',async e=>{if(!e.target.closest('#shopPay'))return;e.preventDefault();
  const f=e.target,btn=f.querySelector('.go');btn.disabled=true;btn.textContent='Gönderiliyor…';
  let msg='';
  try{const r=await fetch('/api/orders',{method:'POST',body:JSON.stringify({...Object.fromEntries(new FormData(f)),c:shopCart})});const d=await r.json();
    if(!r.ok)msg=d.error||'Sipariş gönderilemedi';
    else{shopCart=[];shopCount();document.getElementById('shopPay').innerHTML=`<div class="box"><h2>Siparişiniz alındı</h2><p>Sipariş no: ${Number(d.id)}</p><button data-s="close">Kokulara dön</button></div>`;return}
  }catch(x){msg='Bağlantı kurulamadı'}
  btn.disabled=false;btn.textContent='Test siparişi oluştur';alert(msg)});
const SHOP_STATUS=['Yeni','Hazırlanıyor','Kargoda','Teslim edildi','İptal'];
async function shopOrders(){
  const el=document.getElementById('shopOrders');if(!el||!adminSessionPin)return;
  const head='<h4>Siparişler</h4><button type="button" class="btn-green" id="shopRefresh" style="padding:8px 14px">Yenile</button>';
  try{const r=await fetch('/api/orders',{headers:{'x-admin-pin':adminSessionPin}});const d=await r.json();if(!r.ok)throw new Error(d.error);
    el.innerHTML=head+(d.map(o=>`<div style="border-bottom:1px solid #ddd;padding:8px 0"><b>#${Number(o.id)}</b> · ${escapeHtml(new Date(o.Tarih).toLocaleString('tr-TR'))}<br>${escapeHtml(o.AdSoyad)} · ${escapeHtml(o.Telefon)}<br>${escapeHtml(o.Adres)} (${escapeHtml(o.Odeme)})<br>${escapeHtml(o.Urunler).replace(/\n/g,'<br>')}<br><select data-order="${Number(o.id)}">${SHOP_STATUS.map(x=>`<option ${x===o.Durum?'selected':''}>${x}</option>`).join('')}</select></div>`).join('')||'<p>Henüz sipariş yok.</p>');
  }catch(x){el.innerHTML=head+'<p>'+escapeHtml(x.message||'Siparişler alınamadı')+'</p>'}
}
document.addEventListener('click',e=>{if(e.target.id==='shopRefresh')shopOrders()});
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset.order)return;
  const r=await fetch('/api/orders/'+t.dataset.order,{method:'PATCH',headers:{'x-admin-pin':adminSessionPin},body:JSON.stringify({status:t.value})});if(!r.ok)alert('Durum kaydedilemedi')});
const shopDetail=openDetailModal;
openDetailModal=function(kod){
  shopDetail(kod);const item=catalog.find(p=>p.Kod===kod);if(!item)return;
  const body=document.querySelector('#detailModal .modal-body');let box=body.querySelector('.shop-modal-img');
  document.getElementById('modalCompareBtn').textContent=t('compareAdd');
  if(!box){box=document.createElement('div');box.className='shop-modal-img';body.prepend(box)}
  const k=shopKey(item);box.innerHTML=`<img src="img/${k}.webp" alt="Şişe"><img src="img/${k}2.webp" alt="Kutu">`;
};
(function(){
  const b=document.createElement('button');b.id='shopCartBtn';b.type='button';b.onclick=shopOpen;
  document.getElementById('openAdminBtn').before(b);shopCount();
  /* yönetim panelinde personel bölümleri yerine siparişler */
  const panel=document.querySelector('[data-admin-panel="staff"]');
  panel.querySelectorAll('.admin-section').forEach(s=>{if(!s.querySelector('#adminPasswordForm'))s.style.display='none'});
  const sec=document.createElement('div');sec.className='admin-section';sec.id='shopOrders';panel.prepend(sec);
  new MutationObserver(()=>shopOrders()).observe(document.getElementById('adminModal'),{attributes:true,attributeFilter:['class']});
  const tab=document.querySelector('[data-admin-tab="staff"]');tab.removeAttribute('data-i18n');tab.textContent='Siparişler & Şifre';
  renderCatalog();
})();
