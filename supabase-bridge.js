window.AB_SUPABASE = {
  url: 'https://bsxjllxopskretjyimrr.supabase.co',
  anonKey: 'sb_publishable_SQdrRK7lxZo-6uflr9A4BA_XxsD_4iM'
};

async function sbFetch(path, opts = {}) {
  const { url, anonKey } = window.AB_SUPABASE;
  const headers = Object.assign({
    apikey: anonKey,
    Authorization: `Bearer ${opts.token || anonKey}`,
    'Content-Type': 'application/json'
  }, opts.headers || {});

  const res = await fetch(`${url}/rest/v1/${path}`, {
    method: opts.method || 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Supabase (${res.status}): ${txt}`);
  }
  return res.status === 204 ? null : res.json();
}

// Katalog + varyantları birlikte çeker
window.loadSupabaseCatalog = async function () {
  const rows = await sbFetch(
    'products?select=*,product_variants(*)&is_active=eq.true&order=sort_order.asc,code.asc'
  );
  return rows;
};

// Site ayarlarını (ticker, renkler vb.) çeker
window.loadSupabaseSettings = async function () {
  const rows = await sbFetch('site_settings?select=key,value');
  return Object.fromEntries(rows.map(r => [r.key, r.value]));
  // Eski /api/... isteklerini yakalayıp Supabase'e yönlendirir
(function patchApiFetch() {
  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url) || '';

    // Sadece kendi sitemizdeki /api/ isteklerini yakala
    const apiIdx = urlStr.indexOf('/api/');
    if (apiIdx === -1 || urlStr.includes('supabase.co') || urlStr.includes('workers.dev')) {
      return origFetch(input, init);
    }

    const path = urlStr.slice(apiIdx).split('?')[0];
    const jsonRes = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });

    try {
      // 1) Kategori ürünleri
      if (path === '/api/category-products') {
        const rows = await sbFetch(
          'products?select=*,product_variants(*)&is_active=eq.true&order=sort_order.asc,code.asc'
        );
        return jsonRes(rows || []);
      }

      // 2) Kampanyalar
      if (path === '/api/campaigns') {
        const rows = await sbFetch('campaigns?select=*&is_active=eq.true');
        return jsonRes(rows || []);
      }

      // 3) Eksik sayısı (panel hatasını susturur)
      if (path === '/api/shortages/count') {
        return jsonRes({ count: 0 });
      }

      // 4) Site ayarları (Hakkımızda, İletişim vb.)
      if (path === '/api/settings' || path === '/api/site-settings') {
        const rows = await sbFetch('site_settings?select=key,value');
        const map = Object.fromEntries((rows || []).map(r => [r.key, r.value]));
        return jsonRes(map);
      }

      // Diğer /api/ istekleri için şimdilik boş yanıt dön
      return jsonRes({ ok: true, data: [] });
    } catch (err) {
      console.error('Supabase köprü hatası:', path, err);
      return jsonRes({ error: err.message }, 500);
    }
  };
})();
};
