// Üyelik: Supabase Auth
const SB='https://bsxjllxopskretjyimrr.supabase.co',SBK='sb_publishable_SQdrRK7lxZo-6uflr9A4BA_XxsD_4iM';
const SITE_URL=location.origin+location.pathname;
const sb=async(path,method='GET',body,token)=>{
  const r=await fetch(SB+path,{method,headers:{apikey:SBK,Authorization:'Bearer '+(token||SBK),'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
  const t=await r.text(),d=t?JSON.parse(t):null;
  if(!r.ok){const m={invalid_credentials:'E-posta veya şifre hatalı.',email_not_confirmed:'Önce e-postanıza gelen doğrulama bağlantısına tıklayın.',user_already_exists:'Bu e-posta ile zaten üyelik var.',over_email_send_rate_limit:'Çok fazla e-posta istendi, biraz sonra deneyin.',email_address_not_authorized:'Doğrulama e-postası şu an gönderilemiyor.',weak_password:'Daha güçlü bir şifre seçin.'};throw new Error(m[d?.error_code]||d?.msg||'İşlem başarısız.')}
  return d;
};
// E-postadaki doğrulama / şifre sıfırlama bağlantısından dönüş
(async()=>{
  const h=new URLSearchParams(location.hash.slice(1)),token=h.get('access_token'),type=h.get('type');
  if(!token)return;
  history.replaceState(null,'',location.pathname);
  try{
    if(type==='recovery'){const p=prompt('Yeni şifreniz (en az 8 karakter):');if(!p||p.length<8)return alert('Şifre değiştirilmedi.');await sb('/auth/v1/user','PUT',{password:p},token);alert('Şifreniz değiştirildi. Giriş yapabilirsiniz.')}
    else alert('E-posta adresiniz doğrulandı. Giriş yapabilirsiniz.');
  }catch(e){alert(e.message)}
})();
/* AromaBar satış katmanı: menü, sayfalar, hesap, sepet, ödeme */
const ls=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let shopCart=ls('ab_cart',[]),SITE={},loaded=false,payStep=1,payData={};
const E=s=>escapeHtml(String(s??''));
const PAGES={hakkimizda:'Hakkımızda',iletisim:'İletişim',blog:'Blog',hesabim:'Hesabım',iade:'İade ve Değişim',mesafeli:'Mesafeli Satış Sözleşmesi',kvkk:'KVKK Aydınlatma Metni',gizlilik:'Gizlilik ve Çerez Politikası'};
const CATS=['Parfümler','Çubuklu Oda Kokuları','Su Bazlı Kokular','Kartuşlar','Nebu Esanslar','Cihazlar'];
const api=async(p,method='GET',body,h={})=>{const r=await fetch('/api/'+p,{method,headers:h,body:body&&JSON.stringify(body)});const d=await r.json();if(!r.ok)throw new Error(d.error||'Hata');return d};
function shopKey(i){const c=String(i.Kod).trim()[0];return c==='W'?'w':c==='U'?'u':'m'}
function shopImg(i){return 'img/'+shopKey(i)+'.webp'}
const VOL=['30 ml','50 ml','100 ml'];shopCart=shopCart.filter(c=>c.urun||VOL.includes(c.ml));
const series=k=>String(k).split(' ').pop();
const unit=(k,ml)=>Number((SITE.fiyatKod||{})[k+' '+ml])||0;
const price=c=>c.urun?c.f:unit(c.kod,c.ml);
const KAT={cubuklu:360,'su-bazli':300,kartus:250,nebu:1200},pick={};
const num=v=>Number(String(v??'').replace(/[^\d.,]/g,'').replace(/\./g,'').replace(',','.'))||0;
const uPrice=p=>num(p.price)||KAT[p.category]||0;
const uOut=id=>(SITE['stok-urun']||[]).includes(String(id));
const out=(kod,ad)=>(SITE.stok||[]).includes(kod+'|'+ad);
const gross=()=>shopCart.reduce((a,c)=>a+price(c)*c.n,0);
// Worker ile aynı kampanya hesabı
function total(){
  const camps=SITE.kampanyalar||[],units=shopCart.flatMap(c=>Array(c.n).fill({cat:c.urun?(c.cat||(typeof categoryProducts!=='undefined'&&categoryProducts.find(p=>p.id===c.urun)?.category)):'parfum',p:Number(price(c))}));
  let bundle=0;
  for(const cat of new Set(units.map(u=>u.cat))){
    const p=units.filter(u=>u.cat===cat).map(u=>u.p).sort((a,b)=>b-a),rules=camps.filter(c=>(c.type==='nth'||c.type==='xy')&&c.x>=2&&(c.categories||[]).includes(cat)),best=[0];
    for(let n=1;n<=p.length;n++){best[n]=best[n-1];for(const r of rules){if(n<r.x)continue;const d=r.type==='nth'?p[n-1]*r.discount_percent/100:p.slice(n-(r.x-r.y),n).reduce((a,v)=>a+v,0);best[n]=Math.max(best[n],best[n-r.x]+d)}}
    bundle+=best[p.length];
  }
  const g=gross(),cart=camps.filter(c=>g>=Number(c.min_total||0)).map(c=>c.type==='cart_percent'?g*c.discount_percent/100:c.type==='cart_fixed'?Number(c.amount):0);
  return Math.round((g-Math.min(g,Math.max(bundle,0,...cart)))*100)/100;
}
const ship=()=>{const k=SITE.kargo||{},limit=num(k.limit)||600,free=total()>=limit||(SITE.kampanyalar||[]).some(c=>c.type==='free_shipping'&&gross()>=Number(c.min_total||0)),fee=free?0:num(k.ucret);
  return{fee,html:`<p>Kargo: <b>${free?'Ücretsiz':fee?tl(fee):'ayrıca bildirilecek'}</b>${free?'':`<br><small>${tl(limit-total())} daha ekleyin, kargo ücretsiz olsun</small>`}</p>`}};
const discount=()=>gross()>total()?`<p>Kampanya indirimi: −${tl(gross()-total())}</p>`:'';
function setTxt(el,t){if(el.textContent!==t)el.textContent=t}
const mlSelect=kod=>{const s=document.createElement('select');s.className='abMl';s.dataset.kod=kod;s.setAttribute('aria-label','Boy seçin');return s};
function fill(s,kod){const sig=kod+loaded+VOL.map(v=>unit(kod,v));if(s.dataset.sig!==sig){s.dataset.sig=sig;s.dataset.kod=kod;s.innerHTML='<option value="">ml seçin</option>'+VOL.map(v=>`<option value="${v}">${v}${loaded?' - '+unit(kod,v)+' ₺':''}</option>`).join('')}
  if(s.value!==(pick[kod]||''))s.value=pick[kod]||''}
function state(btn,kod,gone){const off=gone||!pick[kod]||!loaded;if(btn.disabled!==off){btn.disabled=off;btn.style.opacity=off?.45:1}
  setTxt(btn,gone?'Tükendi':t('compareAdd'))}
function priceTags(){
  document.querySelectorAll('.perfume-card').forEach(card=>{const btn=card.querySelector('[data-compare-kod]');if(!btn)return;
    const i=catalog.find(p=>p.Kod===decodeURIComponent(btn.dataset.compareKod));if(!i)return;
    const gone=out(i.Kod,i.Muadil);if(btn.disabled!==gone){btn.disabled=gone;btn.style.opacity=gone?.45:1}setTxt(btn,gone?'Tükendi':t('compareAdd'))});
  document.querySelectorAll('.cp-card').forEach(card=>{const p=categoryProducts.find(x=>String(x.id)===card.dataset.cpOpen);if(!p)return;
    const body=card.querySelector('.cp-body');let pr=body.querySelector('.abFiyat');if(!pr){pr=document.createElement('div');pr.className='abFiyat';body.appendChild(pr)}
    setTxt(pr,loaded&&uPrice(p)?uPrice(p)+' ₺':'');
    let b=body.querySelector('.abAdd');if(!b){b=document.createElement('button');b.type='button';b.className='abBtn abAdd';b.dataset.add=p.id;body.appendChild(b)}
    const gone=uOut(p.id),off=gone||!loaded||!uPrice(p);if(b.disabled!==off){b.disabled=off;b.style.opacity=off?.45:1}setTxt(b,gone?'Tükendi':t('compareAdd'))});
}
function modalState(kod){const btn=document.getElementById('modalCompareBtn');const i=catalog.find(p=>p.Kod===kod);if(!i)return;
  let s=document.getElementById('abModalMl');if(!s){s=mlSelect(kod);s.id='abModalMl';btn.after(s)}fill(s,kod);state(btn,kod,out(i.Kod,i.Muadil))}
function addProduct(id){const p=categoryProducts.find(x=>String(x.id)===String(id));if(!p||uOut(id))return;
  const x=shopCart.find(c=>c.urun===p.id);x?x.n++:shopCart.push({urun:p.id,kod:'',ad:p.name,ml:'',f:uPrice(p),img:p.imageUrl||'',n:1});shopCount();drawer()}
function ticker(){const host=document.querySelector('#homeView .home-head-right');if(!host)return;const text=((SITE.duyuru||ls('ab_duyuru',null)||{}).metin||'').trim();
  if(SITE.duyuru)put('ab_duyuru',SITE.duyuru);
  let el=document.getElementById('abTicker');if(!el){el=document.createElement('div');el.id='abTicker';el.innerHTML='<span></span>';host.prepend(el)}
  el.hidden=!text;setTxt(el.firstChild,text);el.firstChild.style.animationDuration=Math.max(12,text.length/5)+'s'}
const tl=n=>n?'₺ '+n.toFixed(2):'';
const rich=t=>String(t||'').split(/\n{2,}/).map(p=>p.startsWith('## ')?`<h2>${E(p.slice(3))}</h2>`:`<p>${E(p).replace(/\n/g,'<br>')}</p>`).join('');
const safeUrl=u=>/^https?:\/\//i.test(u||'')?E(u):'';
const pic=u=>safeUrl(u)?`<img src="${safeUrl(u)}" alt="">`:'';
function shopCount(){put('ab_cart',shopCart);const b=document.querySelector('#shopCartBtn b');if(b)b.textContent=shopCart.reduce((a,c)=>a+c.n,0)}
function shopAdd(kod){
  const i=catalog.find(p=>p.Kod===kod);if(!i)return;
  if(out(i.Kod,i.Muadil))return alert('Bu ürün tükendi.');
  const ml=pick[kod];if(!ml)return alert('Lütfen önce ml seçin.');
  if(!unit(kod,ml))return alert('Fiyat alınamadı, sayfayı yenileyin.');
  const x=shopCart.find(c=>c.kod===kod&&c.ml===ml);x?x.n++:shopCart.push({kod,ad:i.Muadil,ml,n:1});
  shopCount();document.getElementById('closeDetailModal')?.click();drawer();
}
const thumb=c=>c.urun?(safeUrl(c.img)||'img/u.webp'):`img/${shopKey({Kod:c.kod})}.webp`;
const rows=(edit)=>shopCart.map((c,i)=>`<div class="abItem"><img src="${thumb(c)}" alt=""><div><b>${E(c.kod)}</b> ${E(c.ad)}<br>
 ${edit?`${c.urun?'':`<select data-ml="${i}">${VOL.map(v=>`<option ${v===c.ml?'selected':''}>${v}</option>`).join('')}</select>`} <b>${tl(price(c))}</b><br><button type="button" class="q" data-q="-1" data-i="${i}">−</button> ${c.n} <button type="button" class="q" data-q="1" data-i="${i}">+</button> <a href="#" data-del="${i}">Kaldır</a>`:`${E(c.ml)} × ${c.n} <b>${tl(price(c)*c.n)}</b>`}</div></div>`).join('')||'<p>Sepetiniz boş.</p>';
function drawer(){
  let d=document.getElementById('abDrawer');if(!d){d=document.createElement('aside');d.id='abDrawer';document.body.appendChild(d)}
  d.innerHTML=`<h3>Sepetim <button class="q" data-x="abDrawer" style="float:right">✕</button></h3><div class="list">${rows(true)}</div>${total()?`${discount()}<p>Ara toplam: ${tl(total())}</p>${ship().html}<p><b>Toplam: ${tl(total()+ship().fee)}</b></p>`:''}
  ${shopCart.length?'<button class="abBtn" data-pay="1">Ödemeye geç</button><button class="abBtn o" data-pay="cart">Sepete git</button>':''}`;
}
function overlay(id,html,wide){let d=document.getElementById(id);if(!d){d=document.createElement('div');d.id=id;d.className='abOver';document.body.appendChild(d)}
  d.innerHTML=`<header><a href="#" data-x="${id}">← AROMABAR</a></header><main class="${wide?'abPay':''}">${html}</main>`}
function checkout(){
  document.getElementById('abDrawer')?.remove();
  const f=(n,p,t='text',req=true)=>`<input name="${n}" type="${t}" placeholder="${p}" value="${E(payData[n])}" ${req?'required':''}>`;
  const step=(n,t,body)=>`<div class="abStep"><h3><span>${n}</span>${t}</h3>${payStep===n?body:''}</div>`;
 overlay(
  'shopPay',
  `<form id="abPayForm">` +
    step(
      1,
      'Adres',
      f('email', 'E-posta', 'email') +
        f('isim', 'Ad') +
        f('soyad', 'Soyad') +
        f('adres', 'Adres') +
        f('daire', 'Apartman, daire', 'text', false) +
        f('posta', 'Posta kodu', 'text', false) +
        f('il', 'İl') +
        f('ilce', 'İlçe') +
        f('tel', 'Telefon', 'tel') +
        '<button class="abBtn">Kargo ile Devam Et</button>'
    ) +
    `<input type="hidden" name="kargo" value="Ücretsiz Kargo"><div class="abSec abFreeShip">Ücretsiz Kargo</div>` +
    step(
      2,
      'Ödeme',
      ['Banka / Kredi Kartı']
        .map((v, i) => `<label class="abSec"><input type="radio" name="od" value="${v}" ${i ? '' : 'checked'}>${v}</label>`)
        .join('') +
        '<label class="abSec"><input type="checkbox" name="sozlesme" value="1" required style="width:auto"> <a href="#s=mesafeli" target="_blank">Ön bilgilendirme ve Mesafeli Satış Sözleşmesi</a> metnini okudum, onaylıyorum.</label><p>Test aşaması: karttan henüz ödeme alınmaz.</p><div id="abTurnstile"></div><button class="abBtn">Siparişi Tamamla</button>'
    ) +
    '</form>' +
    `<div>${rows(false)}${total() ? `${discount()}${ship().html}<h2>Toplam ${tl(total() + ship().fee)}</h2>` : ''}</div>`,
  true
);
  showTurnstile();
}
// Sahte sipariş koruması (Cloudflare Turnstile)
let tsKey=null;
fetch('https://aromabar-api.batuhann-bozkurtt.workers.dev/config').then(r=>r.json()).then(d=>{
  if(!d.turnstile)return;tsKey=d.turnstile;
  const sc=document.createElement('script');sc.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';sc.onload=showTurnstile;document.head.appendChild(sc);
}).catch(()=>{});
function showTurnstile(){const el=document.getElementById('abTurnstile');if(el&&tsKey&&window.turnstile&&!el.childElementCount)turnstile.render(el,{sitekey:tsKey})}
document.addEventListener('submit',async e=>{
  const f=e.target;if(f.id!=='abPayForm'&&f.id!=='abLogin')return;e.preventDefault();
  const v=Object.fromEntries(new FormData(f));
  if(f.id==='abLogin'){try{
    const email=v.email.trim();
    if(e.submitter.value==='kayit'){
      if(!v.ad.trim())throw new Error('Ad soyad yazın.');
      await sb('/auth/v1/signup?redirect_to='+encodeURIComponent(SITE_URL),'POST',{email,password:v.password,data:{ad:v.ad.trim(),telefon:v.telefon.trim(),izin:v.izin==='1'}});
      return alert('E-postanıza doğrulama bağlantısı gönderdik.');
    }
    const d=await sb('/auth/v1/token?grant_type=password','POST',{email,password:v.password});
    put('ab_user',{ad:d.user.user_metadata?.ad||email,email,token:d.access_token});page('hesabim');
  }catch(x){alert(x.message)}return}
  Object.assign(payData,v);if(payStep<2){payStep++;return checkout()}
  const p=payData,u=ls('ab_user',null);
  try{const d=await api('orders','POST',{customer:{name:p.isim+' '+p.soyad,phone:p.tel,email:p.email,city:p.il,district:p.ilce,address:`${p.adres} ${p.daire||''}`.trim(),postal_code:p.posta,consent:p.sozlesme==='1'},turnstile:v['cf-turnstile-response'],c:shopCart});
    shopCart=[];payStep=1;shopCount();overlay('shopPay',`<h2>Siparişiniz alındı</h2><p>Sipariş no: ${E(d.order_no)}<br>Toplam: ${tl(Number(d.total))}</p>`)}catch(x){alert(x.message);window.turnstile?.reset()}
});
async function page(k){
  if(k==='hesabim'){const u=ls('ab_user',null);
    if(!u)return overlay('abPage',`<h1>Hesabım</h1><form id="abLogin"><input name="ad" placeholder="Ad soyad (yalnızca yeni üyelik)"><input name="telefon" type="tel" placeholder="Telefon (yalnızca yeni üyelik)"><input name="email" type="email" placeholder="E-posta" required><input name="password" type="password" minlength="8" placeholder="Şifre (en az 8 karakter)" required><label style="display:block"><input type="checkbox" name="izin" value="1" style="width:auto"> Kampanyalardan e-posta ve SMS ile haberdar olmak istiyorum (isteğe bağlı)</label><button class="abBtn" value="giris">Giriş yap</button><button class="abBtn o" value="kayit">Üye ol</button></form><p><a href="#s=kvkk" target="_blank">KVKK Aydınlatma Metni</a> · <a href="#" id="abForgot">Şifremi unuttum</a></p>`);
    overlay('abPage',`<h1>Merhaba ${E(u.ad)}</h1><h2>Siparişlerim</h2><div id="abMine">Yükleniyor…</div><button class="abBtn o" data-out="1">Çıkış yap</button>`);
    try{const r=await sb('/rest/v1/orders?select=order_no,order_status,total,items,carrier,tracking_no&email=ilike.'+encodeURIComponent((u.email||'').replace(/[\\%_]/g,'\\$&'))+'&order=created_at.desc','GET',null,u.token);document.getElementById('abMine').innerHTML=r.map(o=>`<p><b>${E(o.order_no)}</b> ${E(o.order_status)} · ${Number(o.total).toFixed(2)} ₺<br>${(o.items||[]).map(i=>E(`${i.qty} × ${i.name} ${i.label}`)).join('<br>')}${o.tracking_no?`<br>${E(o.carrier||'')} takip: ${E(o.tracking_no)}`:''}</p>`).join('')||'Henüz siparişiniz yok.'}catch(x){put('ab_user',null);page('hesabim')}
    return}
  const c=(SITE['sayfa-'+k])||{};
  const body=k==='blog'?((SITE.blog||[]).map(p=>`<article><h2>${E(p.baslik)}</h2>${pic(p.gorsel)}${p.html?clean(p.html):rich(p.metin)}</article>`).join('')||'<p>Henüz yazı yok.</p>'):(c.html?clean(c.html):rich(c.metin||'Bu sayfanın içeriği henüz eklenmedi.'));
  overlay('abPage',`${pic(c.gorsel)}<h1>${E(c.baslik||PAGES[k])}</h1>${body}`);
}
const IMZA=[...document.querySelectorAll('#homeView .home-head div')].find(d=>d.textContent.trim().startsWith('Design & Development'));
function decorate(){
  const g=SITE.genel||{},link=(h,t)=>`<a href="${h}" target="_blank" rel="noopener">${t}</a>`,pl=k=>link('#s='+k,PAGES[k]);
  document.getElementById('abNav').innerHTML=['hakkimizda','iletisim','blog'].map(pl).join('');
  document.getElementById('abFoot').innerHTML=`<div class="cols"><div><h4>AROMABAR</h4>${E(g.slogan||'Kaliteli ürünler, hızlı kargo ve kolay iade.')}</div>
   <div><h4>Alışveriş</h4>${CATS.map((t,i)=>link('#k='+i,t)).join('')}</div><div><h4>Kurumsal</h4>${['hakkimizda','iletisim','blog','hesabim'].map(pl).join('')}</div>
   <div><h4>Yardım</h4>${['iade','mesafeli','kvkk','gizlilik'].map(pl).join('')}</div></div>
   <div class="cols pay"><div>© ${new Date().getFullYear()} AROMABAR</div><div style="display:flex;gap:14px">${['instagram','shopier','whatsapp'].map(k=>safeUrl(g[k])?link(safeUrl(g[k]),k):'').join('')}</div><div></div></div>`;
  if(IMZA)document.querySelector('#abFoot .pay > div').appendChild(IMZA);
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
document.addEventListener('click',e=>{const k=e.target.closest('.perfume-card [data-compare-kod]');if(k){e.preventDefault();e.stopPropagation();openDetailModal(decodeURIComponent(k.dataset.compareKod))}},true);
document.addEventListener('click',e=>{const b=e.target.closest('.abAdd');if(b){e.preventDefault();e.stopPropagation();addProduct(b.dataset.add)}},true);
document.addEventListener('change',async e=>{const t=e.target;
  if(t.classList.contains('abMl')){pick[t.dataset.kod]=t.value;priceTags();if(t.id==='abModalMl')modalState(t.dataset.kod);return}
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
  if(!box){box=document.createElement('div');box.className='shop-modal-img';body.prepend(box)}
  const k=shopKey(i);box.innerHTML=`<img src="img/${k}.webp" alt="Şişe"><img src="img/${k}2.webp" alt="Kutu">`;
  modalState(kod);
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
  shopCount();renderCatalog();priceTags();new MutationObserver(priceTags).observe(document.getElementById('perfumeView'),{childList:true,subtree:true});new MutationObserver(priceTags).observe(document.getElementById('categoryView'),{childList:true,subtree:true});decorate();hashRoute();addEventListener('hashchange',hashRoute);
  ticker();
  try{localStorage.removeItem('ab_site')}catch(e){}
  try{SITE=await api('content')}catch(e){}
  loaded=true;decorate();priceTags();ticker();if(location.hash.startsWith('#s='))hashRoute();
})();

document.addEventListener('click',async e=>{
  if(e.target.id!=='abForgot')return;e.preventDefault();
  const email=document.querySelector('#abLogin [name=email]').value.trim();
  if(!email)return alert('Önce e-posta adresinizi yazın.');
  try{await sb('/auth/v1/recover?redirect_to='+encodeURIComponent(SITE_URL),'POST',{email});alert('Şifre sıfırlama bağlantısı gönderildi.')}catch(x){alert(x.message)}
});

// Panel editöründen gelen HTML'i güvenli hale getirir
function clean(html){
  const d=new DOMParser().parseFromString(html,'text/html');
  d.querySelectorAll('script,style,iframe,object,embed,form,link,meta,svg,math,base').forEach(e=>e.remove());
  d.body.querySelectorAll('*').forEach(e=>[...e.attributes].forEach(a=>{if(a.name.startsWith('on')||(['href','src'].includes(a.name)&&!/^(https?:|mailto:|tel:|#)/i.test(a.value.trim())))e.removeAttribute(a.name)}));
  return d.body.innerHTML;
}
document.head.insertAdjacentHTML('beforeend','<style>.ql-align-center{text-align:center}.ql-align-right{text-align:right}.ql-align-justify{text-align:justify}.ql-size-small{font-size:.75em}.ql-size-large{font-size:1.5em}.ql-size-huge{font-size:2.5em}.ql-font-serif{font-family:serif}.ql-font-monospace{font-family:monospace}</style>');
