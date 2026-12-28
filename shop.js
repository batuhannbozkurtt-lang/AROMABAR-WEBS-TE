/* AromaBar satış katmanı: menü, sayfalar, hesap, sepet, ödeme */
const ls=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let shopCart=ls('ab_cart',[]),SITE=ls('ab_site',{}),payStep=1,payData={};
const E=s=>escapeHtml(String(s??''));
const PAGES={hakkimizda:'Hakkımızda',iletisim:'İletişim',blog:'Blog',hesabim:'Hesabım',iade:'İade ve Değişim',mesafeli:'Mesafeli Satış Sözleşmesi',kvkk:'KVKK Aydınlatma Metni',gizlilik:'Gizlilik ve Çerez Politikası'};
const CATS=['Parfümler','Çubuklu Oda Kokuları','Su Bazlı Kokular','Kartuşlar','Nebu Esanslar','Cihazlar'];
const api=async(p,method='GET',body,h={})=>{const r=await fetch('/api/'+p,{method,headers:h,body:body&&JSON.stringify(body)});const d=await r.json();if(!r.ok)throw new Error(d.error||'Hata');return d};
function shopKey(i){const c=String(i.Kod).trim()[0];return c==='W'?'w':c==='U'?'u':'m'}
function shopImg(i){return 'img/'+shopKey(i)+'.webp'}
const tierOf = (kod) => String(kod || '').trim().split(/\s+/).pop().toUpperCase();
const priceFor = (kod, ml) => Number((SITE.fiyat || {})[tierOf(kod) + ' ' + ml]) || 0;
const total=()=>shopCart.every(price)?shopCart.reduce((a,c)=>a+price(c)*c.n,0):0;
const tl=n=>n?'₺ '+n.toFixed(2):'';
const rich=t=>String(t||'').split(/\n{2,}/).map(p=>p.startsWith('## ')?`<h2>${E(p.slice(3))}</h2>`:`<p>${E(p).replace(/\n/g,'<br>')}</p>`).join('');
const safeUrl=u=>/^https?:\/\//i.test(u||'')?E(u):'';
const pic=u=>safeUrl(u)?`<img src="${safeUrl(u)}" alt="">`:'';
function shopCount(){put('ab_cart',shopCart);const b=document.querySelector('#shopCartBtn b');if(b)b.textContent=shopCart.reduce((a,c)=>a+c.n,0)}
function shopAdd(kod, ml) {
  const i = catalog.find(p => p.Kod === kod);
  if (!i || !ml) return;
  const x = shopCart.find(c => c.kod === kod && c.ml === ml);
  x ? x.n++ : shopCart.push({ kod, ad: i.Muadil, ml, n: 1 });
  shopCount();
  document.getElementById('closeDetailModal')?.click();
  drawer();
}
const rows=(edit)=>shopCart.map((c,i)=>`<div class="abItem"><img src="img/${shopKey({Kod:c.kod})}.webp" alt=""><div><b>${E(c.kod)}</b> ${E(c.ad)}<br>
 ${edit?`<select data-ml="${i}">${['10 ml','30 ml','50 ml','100 ml'].map(v=>`<option ${v===c.ml?'selected':''}>${v}</option>`).join('')}</select> <b>${tl(price(c))}</b><br><button type="button" class="q" data-q="-1" data-i="${i}">−</button> ${c.n} <button type="button" class="q" data-q="1" data-i="${i}">+</button> <a href="#" data-del="${i}">Kaldır</a>`:`${E(c.ml)} × ${c.n} <b>${tl(price(c)*c.n)}</b>`}</div></div>`).join('')||'<p>Sepetiniz boş.</p>';
function drawer(){
  let d=document.getElementById('abDrawer');if(!d){d=document.createElement('aside');d.id='abDrawer';document.body.appendChild(d)}
  d.innerHTML=`<h3>Sepetim <button class="q" data-x="abDrawer" style="float:right">✕</button></h3><div class="list">${rows(true)}</div>${total()?`<p><b>Ara toplam: ${tl(total())}</b></p>`:''}
  ${shopCart.length?'<button class="abBtn" data-pay="1">Ödemeye geç</button><button class="abBtn o" data-pay="cart">Sepete git</button>':''}`;
}
function overlay(id,html,wide){let d=document.getElementById(id);if(!d){d=document.createElement('div');d.id=id;d.className='abOver';document.body.appendChild(d)}
  d.innerHTML=`<header><a href="#" data-x="${id}">← AROMABAR</a></header><main class="${wide?'abPay':''}">${html}</main>`}
function checkout(){
  document.getElementById('abDrawer')?.remove();
  const f=(n,p,t='text',req=true)=>`<input name="${n}" type="${t}" placeholder="${p}" value="${E(payData[n])}" ${req?'required':''}>`;
  const step=(n,t,body)=>`<div class="abStep"><h3><span>${n}</span>${t}</h3>${payStep===n?body:''}</div>`;
  overlay('shopPay',`<form id="abPayForm">${step(1,'Adres',f('email','E-posta','email')+f('isim','Ad')+f('soyad','Soyad')+f('adres','Adres')+f('daire','Apartman, daire','text',false)+f('posta','Posta kodu','text',false)+f('il','İl')+f('ilce','İlçe')+f('tel','Telefon','tel')+'<button class="abBtn">Kargo ile Devam Et</button>')}
   ${step(2,'Kargo','<p>Standart kargo</p><button class="abBtn">Ödeme ile Devam Et</button>')}
   ${step(3,'Ödeme',['Kredi / banka kartı','Havale / EFT','Kapıda ödeme'].map((v,i)=>`<p><label><input style="width:auto" type="radio" name="od" value="${v}" ${i?'':'checked'}> ${v}</label></p>`).join('')+'<p>Test aşaması: ödeme alınmaz, kart bilgisi istenmez.</p><button class="abBtn">Siparişi Tamamla</button>')}</form>
   <div>${rows(false)}${total()?`<h2>Toplam ${tl(total())}</h2>`:''}</div>`,true);
}
document.addEventListener('submit',async e=>{
  const f=e.target;if(f.id!=='abPayForm'&&f.id!=='abLogin')return;e.preventDefault();
  const v=Object.fromEntries(new FormData(f));
  if(f.id==='abLogin'){try{const d=await api('account/'+(e.submitter.value),'POST',v);put('ab_user',d);page('hesabim')}catch(x){alert(x.message)}return}
  Object.assign(payData,v);if(payStep<3){payStep++;return checkout()}
  const p=payData,u=ls('ab_user',null);
  try{const d=await api('orders','POST',{ad:p.isim+' '+p.soyad,tel:p.tel,adres:`${p.adres} ${p.daire||''} ${p.posta||''} ${p.ilce}/${p.il} · ${p.email}`,od:p.od,c:shopCart},u?{authorization:'Bearer '+u.token}:{});
    shopCart=[];shopCount();overlay('shopPay',`<h2>Siparişiniz alındı</h2><p>Sipariş no: ${Number(d.id)}</p>`)}catch(x){alert(x.message)}
});
async function page(k){
  if(k==='hesabim'){const u=ls('ab_user',null);
    if(!u)return overlay('abPage',`<h1>Hesabım</h1><form id="abLogin"><input name="ad" placeholder="Ad soyad (yalnızca yeni üyelik)"><input name="email" type="email" placeholder="E-posta" required><input name="password" type="password" minlength="8" placeholder="Şifre (en az 8 karakter)" required><button class="abBtn" value="giris">Giriş yap</button><button class="abBtn o" value="kayit">Üye ol</button></form><p><a href="#s=kvkk" target="_blank">KVKK Aydınlatma Metni</a></p>`);
    overlay('abPage',`<h1>Merhaba ${E(u.ad)}</h1><h2>Siparişlerim</h2><div id="abMine">Yükleniyor…</div><button class="abBtn o" data-out="1">Çıkış yap</button>`);
    try{const r=await api('account/siparis','GET',null,{authorization:'Bearer '+u.token});document.getElementById('abMine').innerHTML=r.map(o=>`<p><b>#${Number(o.id)}</b> ${E(o.Durum)}<br>${E(o.Urunler).replace(/\n/g,'<br>')}</p>`).join('')||'Henüz siparişiniz yok.'}catch(x){put('ab_user',null);page('hesabim')}
    return}
  const c=(SITE['sayfa-'+k])||{};
  const body=k==='blog'?((SITE.blog||[]).map(p=>`<article><h2>${E(p.baslik)}</h2>${pic(p.gorsel)}${rich(p.metin)}</article>`).join('')||'<p>Henüz yazı yok.</p>'):rich(c.metin||'Bu sayfanın içeriği henüz eklenmedi.');
  overlay('abPage',`${pic(c.gorsel)}<h1>${E(c.baslik||PAGES[k])}</h1>${body}`);
}
function decorate(){
  const g=SITE.genel||{},link=(h,t)=>`<a href="${h}" target="_blank" rel="noopener">${t}</a>`,pl=k=>link('#s='+k,PAGES[k]);
  document.getElementById('abNav').innerHTML=['hakkimizda','iletisim','blog'].map(pl).join('');
  document.getElementById('abFoot').innerHTML=`<div class="cols"><div><h4>AROMABAR</h4>${E(g.slogan||'Kaliteli ürünler, hızlı kargo ve kolay iade.')}</div>
   <div><h4>Alışveriş</h4>${CATS.map((t,i)=>link('#k='+i,t)).join('')}</div><div><h4>Kurumsal</h4>${['hakkimizda','iletisim','blog','hesabim'].map(pl).join('')}</div>
   <div><h4>Yardım</h4>${['iade','mesafeli','kvkk','gizlilik'].map(pl).join('')}</div></div>
   <div class="cols pay"><div>© 2026 AROMABAR</div><div style="display:flex;gap:14px">${['instagram','shopier','whatsapp'].map(k=>safeUrl(g[k])?link(safeUrl(g[k]),k):'').join('')}</div><div><span>VISA</span><span>Mastercard</span><span>troy</span></div></div>`;
  (SITE.kartlar||[]).forEach((c,i)=>{const el=document.getElementById('homeGrid')?.children[i];if(!el||!c)return;
    const h=el.querySelector('h2,h3,[class*="title"]');if(h&&c.baslik)h.textContent=c.baslik;
    if(safeUrl(c.gorsel)){el.style.backgroundImage=`linear-gradient(#1e332599,#1e3325cc),url("${c.gorsel.replace(/"/g,'')}")`;el.style.backgroundSize='cover'}});
}
function hashRoute(){const h=location.hash;if(h==='#yonetim'){const go=()=>{const b=document.getElementById('openAdminBtn');b.onclick?b.click():setTimeout(go,300)};return go()}if(h.startsWith('#s=')&&PAGES[h.slice(3)])page(h.slice(3));else if(h.startsWith('#k='))document.getElementById('homeGrid')?.children[+h.slice(3)]?.click()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-x],[data-q],[data-del],[data-pay],[data-out],#shopRefresh');if(!t)return;const d=t.dataset;
  if(t.id==='shopRefresh')return shopOrders();
  e.preventDefault();
  if(d.x){document.getElementById(d.x)?.remove();if(location.hash.startsWith('#s='))history.replaceState(null,'',location.pathname)}
  else if(d.out){put('ab_user',null);page('hesabim')}
  else if(d.pay){payStep=1;if(d.pay==='cart'){document.getElementById('abDrawer').remove();overlay('shopPay',`<h1>Sepetim</h1>${rows(false)}<button class="abBtn" data-pay="1">Ödemeye geç</button>`)}else checkout()}
  else{const i=+(d.del??d.i);if(d.del!==undefined)shopCart.splice(i,1);else{shopCart[i].n=Math.max(1,shopCart[i].n+ +d.q)}shopCount();drawer()}
});
document.addEventListener('change',async e=>{const t=e.target;
  if(t.dataset.ml!==undefined){shopCart[t.dataset.ml].ml=t.value;shopCount();drawer()}
  if(t.dataset.order){try{await api('orders/'+t.dataset.order,'PATCH',{status:t.value},{'x-admin-pin':adminSessionPin})}catch(x){alert(x.message)}}});
async function shopOrders(){
  const el=document.getElementById('shopOrders');if(!el||!adminSessionPin)return;
  const head='<h4>Siparişler</h4><button type="button" class="btn-green" id="shopRefresh" style="padding:8px 14px">Yenile</button>';
  try{const d=await api('orders','GET',null,{'x-admin-pin':adminSessionPin});
    el.innerHTML=head+(d.map(o=>`<p><b>#${Number(o.id)}</b> ${E(o.AdSoyad)} · ${E(o.Telefon)}<br>${E(o.Adres)} (${E(o.Odeme)})<br>${E(o.Urunler).replace(/\n/g,'<br>')}<br><select data-order="${Number(o.id)}">${['Yeni','Hazırlanıyor','Kargoda','Teslim edildi','İptal'].map(x=>`<option ${x===o.Durum?'selected':''}>${x}</option>`).join('')}</select></p>`).join('')||'<p>Henüz sipariş yok.</p>')}
  catch(x){el.innerHTML=head+'<p>'+E(x.message)+'</p>'}
}
const shopDetail=openDetailModal;
openDetailModal=function(kod){
  shopDetail(kod);const i=catalog.find(p=>p.Kod===kod);if(!i)return;
  const body=document.querySelector('#detailModal .modal-body');let box=body.querySelector('.shop-modal-img');
  document.getElementById('modalCompareBtn').textContent=t('compareAdd');
  if(!box){box=document.createElement('div');box.className='shop-modal-img';body.prepend(box)}
  const k=shopKey(i);box.innerHTML=`<img src="img/${k}.webp" alt="$i$e"><img src="img/${k}2.webp" alt="Kutu">`;
  let pickedMl=(window._cardMl&&window._cardMl[kod])||'';
  let picker=body.querySelector('.ab-ml-box');
  if(!picker){picker=document.createElement('div');picker.className='ab-ml-box';box.insertAdjacentElement('afterend',picker);}
  const renderModalMl=()=>{
    picker.innerHTML=`<div class="ab-ml-pills">${['30 ml','50 ml','100 ml'].map(v=>`<button type="button" class="ab-ml-btn${pickedMl===v?' is-active':''}" data-ml="${v}">${v}</button>`).join('')}</div><div class="ab-ml-price">${pickedMl?tl(priceFor(kod,pickedMl)):'Hacim seçin'}</div>`;
    const btn=document.getElementById('modalCompareBtn');if(btn)btn.disabled=!pickedMl;
  };
  renderModalMl();
  picker.onclick=(e)=>{const b=e.target.closest('[data-ml]');if(!b)return;pickedMl=b.dataset.ml;window._cardMl=Object.assign(window._cardMl||{},{[kod]:pickedMl});renderModalMl();};
  const oldBtn=document.getElementById('modalCompareBtn');
  if(oldBtn){const clone=oldBtn.cloneNode(true);oldBtn.replaceWith(clone);clone.textContent=t('compareAdd');clone.disabled=!pickedMl;clone.addEventListener('click',(e)=>{e.preventDefault();e.stopPropagation();if(!pickedMl)return;shopAdd(kod,pickedMl);});}
};
};
(async function(){
  const admin=document.getElementById('openAdminBtn'),icon=(id,path,fn,extra='')=>{const b=document.createElement('button');b.type='button';b.id=id;b.className='abIcon';b.innerHTML=`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="${path}"/></svg>${extra}`;b.onclick=fn;admin.before(b)};
  icon('abUserBtn','M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',()=>window.open('#s=hesabim','_blank'));
  icon('shopCartBtn','M5 8h14l-1 13H6zM9 8V6a3 3 0 016 0v2',drawer,'<b>0</b>');
  const nav=document.createElement('nav');nav.id='abNav';document.getElementById('abUserBtn').parentElement.before(nav);
  const foot=document.createElement('footer');foot.id='abFoot';document.body.appendChild(foot);
  const panel=document.querySelector('[data-admin-panel="staff"]');
  panel.querySelectorAll('.admin-section').forEach(s=>{if(!s.querySelector('#adminPasswordForm'))s.style.display='none'});
  const sec=document.createElement('div');sec.className='admin-section';sec.id='shopOrders';panel.prepend(sec);
  new MutationObserver(()=>shopOrders()).observe(document.getElementById('adminModal'),{attributes:true,attributeFilter:['class']});
  const tab=document.querySelector('[data-admin-tab="staff"]');tab.removeAttribute('data-i18n');tab.textContent='Siparişler & Şifre';
  shopCount();renderCatalog();decorate();hashRoute();addEventListener('hashchange',hashRoute);
  try{SITE=await api('content');put('ab_site',SITE);decorate();if(location.hash.startsWith('#s='))hashRoute()}catch(e){}
})();
