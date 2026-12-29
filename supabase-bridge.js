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
};