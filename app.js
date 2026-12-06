(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const state = { products: [], current: null, stream: null, scanTimer: null, ocrText: '' };
  const nutrientFields = [
    ['energy-kcal_100g','Energía','kcal','energy'],['proteins_100g','Proteínas','g'],['carbohydrates_100g','Hidratos de carbono','g'],['sugars_100g','de los cuales azúcares','g'],['fat_100g','Grasas','g'],['saturated-fat_100g','de las cuales saturadas','g'],['fiber_100g','Fibra','g'],['salt_100g','Sal','g'],['sodium_100g','Sodio','g'],['cholesterol_100g','Colesterol','mg'],['nova-group','Clasificación NOVA','','raw']
  ];
  const shops = [
    ['Mercadona','https://tienda.mercadona.es/'],['Carrefour','https://www.carrefour.es/'],['Lidl','https://www.lidl.es/'],['DIA','https://www.dia.es/'],['Alcampo','https://www.compraonline.alcampo.es/'],['Eroski','https://supermercado.eroski.es/'],['El Corte Inglés','https://www.elcorteingles.es/supermercado/'],['Fabricantes (Google)','https://www.google.com/search?q='],['Búsqueda web','https://www.google.com/search?q=']
  ];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number = (v) => Number.isFinite(Number(v)) ? Number(v) : null;
  function showMessage(el, message) { el.textContent = message; }
  function isBarcode(q) { return /^\d{8,14}$/.test(q.trim()); }
  async function searchProducts(query) {
    const q = query.trim(); if (!q) return;
    $('results-section').hidden = false; $('results').innerHTML = '<p class="muted">Buscando productos…</p>';
    $('result-count').textContent = '';
    try {
      let url;
      if (isBarcode(q)) url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(q)}.json?fields=code,product_name,brands,quantity,nutriments,image_front_url, url`;
      else url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=12&fields=code,product_name,brands,quantity,nutriments,image_front_url,url`;
      const response = await fetch(url, {headers:{'Accept':'application/json'}});
      if (!response.ok) throw new Error('No se pudo consultar Open Food Facts.');
      const data = await response.json();
      const products = isBarcode(q) ? (data.status === 1 && data.product ? [data.product] : []) : (data.products || []);
      state.products = products.filter(p => p.product_name);
      renderResults();
      if (!state.products.length) $('results').innerHTML = '<p class="muted">No hemos encontrado coincidencias en Open Food Facts. Prueba los enlaces de fabricantes y supermercados más abajo.</p>';
    } catch (e) { $('results').innerHTML = `<p class="muted">${esc(e.message)} Comprueba tu conexión e inténtalo de nuevo.</p>`; }
  }
  function renderResults() {
    $('result-count').textContent = `${state.products.length} resultado(s)`;
    $('results').innerHTML = state.products.map((p,i) => `<article class="result-card"><div><h3>${esc(p.product_name)}</h3><p>${esc(p.brands || 'Marca no indicada')} · ${esc(p.quantity || 'Cantidad no indicada')} · EAN ${esc(p.code || '—')}</p></div><button class="secondary" data-product="${i}" type="button">Ver información</button></article>`).join('');
    $('results').querySelectorAll('[data-product]').forEach(btn => btn.addEventListener('click', () => openProduct(state.products[Number(btn.dataset.product)])));
  }
  function openProduct(p) {
    state.current = p; const n = p.nutriments || {};
    $('product-name').textContent = p.product_name || 'Producto sin nombre';
    $('product-meta').textContent = [p.brands,p.quantity,p.code ? `EAN ${p.code}` : ''].filter(Boolean).join(' · ');
    $('nutrition-basis').textContent = 'Por 100 g / 100 ml';
    const rows = [
      ['energy-kcal_100g','Energía','kcal'],['proteins_100g','Proteínas','g'],['carbohydrates_100g','Hidratos de carbono','g'],['sugars_100g','Azúcares','g'],['fat_100g','Grasas','g'],['saturated-fat_100g','Grasas saturadas','g'],['fiber_100g','Fibra','g'],['salt_100g','Sal','g'],['sodium_100g','Sodio','g']
    ];
    const available = rows.map(([key,label,unit]) => { const val = number(n[key]); return val === null ? '' : `<div class="nutrient-row"><span>${label}</span><strong>${format(val)} ${unit}</strong></div>`; }).filter(Boolean);
    $('nutrition-table').innerHTML = available.length ? available.join('') : '<p class="muted" style="padding:12px">No hay datos nutricionales disponibles para este producto.</p>';
    $('unit-weight').value = '';
    const qty = parseQuantity(p.quantity || '');
    if (qty) { $('unit-weight').value = qty.value; $('unit-type').value = qty.unit; }
    $('unit-output').hidden = true;
    $('product-sources').innerHTML = `Fuente: <a href="${esc(p.url || `https://world.openfoodfacts.org/product/${encodeURIComponent(p.code || '')}`)}" target="_blank" rel="noopener">Open Food Facts</a>. Los datos pueden estar incompletos; verifica el envase.`;
    $('product-section').hidden = false; $('product-section').scrollIntoView({behavior:'smooth',block:'start'});
    addHistory(p);
  }
  function format(v) { return new Intl.NumberFormat('es-ES',{maximumFractionDigits:2}).format(v); }
  function parseQuantity(text) {
    const m = String(text).match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|l|cl)\b/i); if (!m) return null;
    let value = Number(m[1].replace(',','.')); let unit = m[2].toLowerCase();
    if (unit === 'kg') value *= 1000; if (unit === 'l') {value *= 1000;unit='ml';} if (unit === 'cl') {value *= 10;unit='ml';} if (unit === 'gr') unit='g';
    return {value,unit:unit==='ml'?'ml':'g'};
  }
  function calculateUnit() {
    if (!state.current) return;
    const amount = number($('unit-weight').value); if (!(amount > 0)) { $('unit-output').hidden=false; $('unit-output').textContent='Introduce una cantidad válida.'; return; }
    const n = state.current.nutriments || {}; const keys = [['energy-kcal_100g','Energía','kcal'],['proteins_100g','Proteínas','g'],['carbohydrates_100g','Hidratos de carbono','g'],['sugars_100g','Azúcares','g'],['fat_100g','Grasas','g'],['saturated-fat_100g','Grasas saturadas','g'],['fiber_100g','Fibra','g'],['salt_100g','Sal','g']];
    const factor = amount/100; const output = keys.map(([k,label,u]) => {const v=number(n[k]); return v===null?'':`<div class="nutrient-row"><span>${label}</span><strong>${format(v*factor)} ${u}</strong></div>`;}).filter(Boolean);
    $('unit-output').innerHTML = output.length ? `<p class="small muted">Valores estimados para ${format(amount)} ${$('unit-type').value}</p>${output.join('')}` : 'No hay nutrientes suficientes para calcular.';
    $('unit-output').hidden=false;
  }
  function addHistory(p) {
    let list = JSON.parse(localStorage.getItem('nutriscan-history') || '[]');
    list = [{name:p.product_name,code:p.code||'',brands:p.brands||''},...list.filter(x=>x.code!==p.code)].slice(0,8);
    localStorage.setItem('nutriscan-history',JSON.stringify(list)); renderHistory();
  }
  function renderHistory() {
    const list=JSON.parse(localStorage.getItem('nutriscan-history')||'[]');
    $('history-list').innerHTML=list.length?list.map(x=>`<div class="history-item" data-code="${esc(x.code)}"><strong>${esc(x.name)}</strong><div>${esc(x.brands)}</div></div>`).join(''):'Todavía no hay consultas.';
    $('history-list').querySelectorAll('[data-code]').forEach(el=>el.addEventListener('click',()=>{if(el.dataset.code)searchProducts(el.dataset.code);else searchProducts(el.textContent.trim());}));
  }
  function buildShopLinks(query) {
    const q=query.trim(); if(!q) return;
    const encoded=encodeURIComponent(q);
    $('shop-links').innerHTML=shops.map(([name,base])=>{
      let url;
      if(name==='Fabricantes (Google)') url=base+encodeURIComponent(`"${q}" fabricante información nutricional España`);
      else if(name==='Búsqueda web') url=base+encodeURIComponent(`${q} información nutricional España supermercado`);
      else url=base+ (name==='Carrefour'?'s?q=':name==='Mercadona'?'search?query=':name==='Lidl'?'q=':name==='DIA'?'search?q=':name==='Alcampo'?'search?text=':name==='Eroski'?'search?query=':'search?q=') + encoded;
      return `<a class="shop-link" href="${esc(url)}" target="_blank" rel="noopener">Buscar en ${esc(name)} ↗</a>`;
    }).join('');
  }
  async function startScan() {
    if (!('BarcodeDetector' in window)) { alert('Tu navegador no admite el escaneo directo. Puedes escribir el código de barras en el buscador.'); return; }
    try {
      state.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      $('camera-video').srcObject=state.stream; $('scan-area').hidden=false; await $('camera-video').play();
      const detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']});
      showMessage($('scan-status'),'Buscando código de barras…');
      const scan=async()=>{if(!state.stream)return;try{const codes=await detector.detect($('camera-video'));if(codes.length){stopScan();$('product-query').value=codes[0].rawValue;searchProducts(codes[0].rawValue);return;}}catch(e){}state.scanTimer=setTimeout(scan,350);}; scan();
    } catch(e) { alert('No se pudo abrir la cámara. Comprueba los permisos del navegador y que uses HTTPS.'); }
  }
  function stopScan(){if(state.scanTimer)clearTimeout(state.scanTimer);if(state.stream){state.stream.getTracks().forEach(t=>t.stop());state.stream=null;} $('scan-area').hidden=true;}
  async function readPhoto(file) {
    if(!file)return;
    $('ocr-status').textContent='Preparando lectura…';$('ocr-output').hidden=true;$('use-ocr').hidden=true;
    if(!window.Tesseract){$('ocr-status').textContent='No se ha podido cargar el lector OCR. Comprueba tu conexión.';return;}
    try {
      const result=await Tesseract.recognize(file,'spa+eng',{logger:m=>{if(m.status==='recognizing text')$('ocr-status').textContent=`Leyendo etiqueta: ${Math.round((m.progress||0)*100)} %`;}});
      state.ocrText=(result.data.text||'').trim(); $('ocr-output').textContent=state.ocrText||'No se ha detectado texto. Prueba con una foto más nítida, enfocada y con buena luz.';
      $('ocr-output').hidden=false; $('use-ocr').hidden=!state.ocrText; $('ocr-status').textContent='Lectura terminada. Revisa el texto extraído; puede contener errores.';
    } catch(e){$('ocr-status').textContent='No se pudo leer la imagen. Prueba con otra fotografía.';}
  }
  $('search-form').addEventListener('submit',e=>{e.preventDefault();searchProducts($('product-query').value);});
  $('shops-form').addEventListener('submit',e=>{e.preventDefault();buildShopLinks($('shops-query').value);});
  $('scan-button').addEventListener('click',startScan); $('stop-scan').addEventListener('click',stopScan);
  $('photo-button').addEventListener('click',()=>$('photo-input').click()); $('photo-input').addEventListener('change',e=>readPhoto(e.target.files[0]));
  $('calculate-unit').addEventListener('click',calculateUnit); $('close-product').addEventListener('click',()=>$('product-section').hidden=true);
  $('clear-history').addEventListener('click',()=>{localStorage.removeItem('nutriscan-history');renderHistory();});
  $('use-ocr').addEventListener('click',()=>{const text=state.ocrText.split('\n').map(s=>s.trim()).filter(s=>s.length>2).slice(0,3).join(' ');$('product-query').value=text;$('shops-query').value=text;searchProducts(text);buildShopLinks(text);});
  renderHistory();
})();
