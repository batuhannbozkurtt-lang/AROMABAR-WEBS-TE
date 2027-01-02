/* AROMABAR — Supabase köprüsü. Katalog, ürünler, içerik ve sipariş Supabase + Worker'a gider;
 * Personel, satış ve eksikler bölümleri kapalıdır. */
(function () {
  const SB = 'https://bsxjllxopskretjyimrr.supabase.co';
  const KEY = 'sb_publishable_SQdrRK7lxZo-6uflr9A4BA_XxsD_4iM';
  const WORKER = 'https://aromabar-api.batuhann-bozkurtt.workers.dev';
  const old = window.fetch.bind(window);
  const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json' } });
  const get = async (path) => {
    const r = await old(`${SB}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
    if (!r.ok) throw new Error('Veriler alınamadı');
    return r.json();
  };
  let cache, at = 0;
  const products = () => {
    if (!cache || Date.now() - at > 60000) {
      at = Date.now();
      cache = get('products?select=*,product_variants(*)&is_active=eq.true&order=sort_order,id').catch((e) => { cache = null; throw e; });
    }
    return cache;
  };
  const G = { M: 'Erkek', W: 'Kadın', U: 'Unisex' };

  async function content() {
    const [rows, camps, list] = await Promise.all([
      get('site_settings?select=key,value'), get('campaigns?select=*&is_active=eq.true'), products(),
    ]);
    const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    if (s.kargo) s.kargo = { limit: String(s.kargo.limit).replace('.', ','), ucret: String(s.kargo.ucret).replace('.', ',') };
    s.fiyatKod = {}; s.stok = []; s['stok-urun'] = [];
    for (const p of list) {
      if (p.category === 'parfum') {
        p.product_variants.forEach((v) => { s.fiyatKod[`${p.code} ${v.label}`] = Number(v.price); });
        if (!p.in_stock) s.stok.push(`${p.code}|${p.name}`);
      } else if (!p.in_stock) p.product_variants.forEach((v) => s['stok-urun'].push(v.id));
    }
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
    s.kampanyalar = camps.filter((c) => (!c.starts_at || c.starts_at <= today) && (!c.ends_at || c.ends_at >= today));
    return s;
  }

  async function order(b) {
    const list = await products();
    const items = b.c.map((c) => {
      const p = c.urun ? list.find((p) => p.product_variants.some((v) => v.id === c.urun)) : list.find((p) => p.code === c.kod);
      const v = p?.product_variants.find((v) => (c.urun ? v.id === c.urun : v.label === c.ml));
      if (!v) throw new Error(`${c.ad} artık satışta değil, sepetten çıkarın.`);
      return { product_id: p.id, variant_id: v.id, code: p.category === 'parfum' ? p.code : '', name: p.name, label: v.label, qty: c.n };
    });
    return old(`${WORKER}/create-order`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items, customer: b.customer, turnstile: b.turnstile }) });
  }

  window.SHOP_API = '/api/catalog';
  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const method = (init?.method || 'GET').toUpperCase();
    try {
      if (method === 'GET' && url === '/api/catalog') {
        return json((await products()).filter((p) => p.category === 'parfum').map((p) => ({
          Kod: p.code, Kategori: `${G[p.gender]} - ${p.tier}`, Muadil: p.name, KokuAilesi: p.notes_summary,
          UstNota: p.top_notes, OrtaNota: p.heart_notes, AltNota: p.base_notes, BenzerKodlar: p.similar_codes,
        })));
      }
      if (method === 'GET' && url.split('?')[0] === '/api/category-products') {
        return json((await products()).filter((p) => p.category !== 'parfum').flatMap((p) => p.product_variants.map((v) => ({
          id: v.id, category: p.category, name: p.name, price: Number(v.price), description: p.description || '', imageUrl: p.image_url || '',
        }))));
      }
      if (method === 'GET' && url === '/api/content') return json(await content());
      if (method === 'POST' && url === '/api/orders' && !init.headers?.['x-admin-pin']) return await order(JSON.parse(init.body));
    } catch (e) {
      return json({ error: e.message }, 502);
    }
    // Eski sistem kaldırıldı: kalan /api/ çağrıları dışarı gitmez
    if (url.startsWith('/api/')) {
      if (url.startsWith('/api/campaigns')) return json([]);
      if (url.startsWith('/api/catalog-pdf')) return json({ available: false });
      return json({ error: 'Bu özellik kapalı.' }, 404);
    }
    return old(input, init);
  };
})();
