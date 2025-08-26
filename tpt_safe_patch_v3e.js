
/* === SAFE TPT PATCH v3f (all-in-one) === */
(function(){
  const $  = (s)=> document.querySelector(s);
  const $$ = (s,root=document)=> Array.from(root.querySelectorAll(s));
  const num= (v)=>{const n=parseFloat(v); return isNaN(n)?0:n;};

  function tptTables(){
    return { tab: $('#tptTabTbl'), liq: $('#tptLiqTbl') };
  }
  function headerIndex(tbl, contains){
    if(!tbl) return -1;
    const head = tbl.querySelector('thead tr') || tbl.querySelector('tr');
    if(!head) return -1;
    const cells = Array.from(head.children);
    const key = String(contains).toLowerCase();
    for(let i=0;i<cells.length;i++){
      if((cells[i].textContent||'').toLowerCase().includes(key)) return i;
    }
    return -1;
  }
  function setCell(tbl, rowIdx, colIdx, val, title=''){
    if(!tbl || colIdx<0) return;
    const rows = tbl.querySelectorAll('tbody tr'); if(rowIdx<0 || rowIdx>=rows.length) return;
    const tds = rows[rowIdx].children;
    if(colIdx>=tds.length) return;
    tds[colIdx].textContent = (val==null? '' : String(val));
    if(title) tds[colIdx].title = title;
  }
  function strengthFromRow(tr){
    let best=0;
    $$('td', tr).forEach(td=>{
      const v=parseFloat((td.textContent||'').replace(/[^\d.]/g,''));
      if([50,100,150,300,400,450,500,600].includes(v)) best=v;
    });
    return best||0;
  }
  function chooseDissolveRate(tabsPerDose){
    const cand=[3,5,8,10]; let best=cand[0], score=1e9;
    for(const r of cand){
      const mix=Math.ceil(tabsPerDose)*r, ml=tabsPerDose*r;
      const near=Math.abs(Math.round(ml)-ml);
      const pen=(mix>10)? (10+(mix-10)*5):0;
      const s=near+pen+0.01*mix; if(s<score){ score=s; best=r; }
    }
    return best;
  }
  function suggestDose(rx, drugName, w, age){
    const name = (drugName||'').toLowerCase();
    if(rx==='3HP'){
      if(name.includes('isoniazid')){
        const perkg = (age>=12)? 15 : 25;
        return Math.min(Math.round(perkg*w), 900);
      }
      if(name.includes('rifapentine')){
        if(w<=14) return 300;
        if(w<=25) return 450;
        if(w<=32) return 600;
        if(w<=50) return 750;
        return 900;
      }
      return null;
    }
    if(rx==='1HP'){
      if(name.includes('isoniazid')) return 300;
      if(name.includes('rifapentine')) return 600;
      return null;
    }
    function clamp(v, cap){ return cap? Math.min(v, cap): v; }
    if(rx==='1HR' || rx==='3-4HR'){
      if(name.includes('isoniazid')){ const min=7*w, max=15*w, mid=(min+max)/2; return Math.round(clamp(mid, 300)); }
      if(name.includes('rifampicin')){ const min=10*w, max=20*w, mid=(min+max)/2; return Math.round(clamp(mid, 600)); }
      return null;
    }
    if(rx==='6-9H'){
      if(name.includes('isoniazid')){ const min=7*w, max=15*w, mid=(min+max)/2; return Math.round(clamp(mid, 300)); }
      return null;
    }
    if(rx==='3-4R'){
      if(name.includes('rifampicin')){ const min=10*w, max=20*w, mid=(min+max)/2; return Math.round(clamp(mid, 600)); }
      return null;
    }
    return null;
  }
  function updateTPTHints(){
    const sel = $('#tptRx'); if(!sel) return;
    const rx = (sel.value||'').toUpperCase();
    const w = num($('#weight')?.value), age=num($('#age')?.value);
    const {tab} = tptTables(); if(!tab) return;

    const nameCol = headerIndex(tab,'ยา');
    let suggCol = headerIndex(tab,'คำแนะนำ'); if(suggCol<0) suggCol = headerIndex(tab,'suggest');
    if(suggCol<0) return;

    const rows = $$('tbody tr', tab);
    rows.forEach((tr,i)=>{
      const drug = (tr.children[nameCol>=0?nameCol:0]?.textContent||'').trim();
      const mg = suggestDose(rx, drug, w, age);
      setCell(tab, i, suggCol, mg==null? '' : mg, mg==null? '' : `rx ${rx}`);
    });
  }
  function autofillTPTAll(){
    const sel = $('#tptRx'); if(!sel) return;
    const rx = (sel.value||'').toUpperCase();
    const w = num($('#weight')?.value), age=num($('#age')?.value);
    const {tab} = tptTables(); if(!tab) return;

    const rows = $$('tbody tr', tab);
    rows.forEach(tr=>{
      const drug = (tr.children[0]?.textContent||'').trim();
      const mgIn = tr.querySelector('input.mg');
      const diss = tr.querySelector('input.diss');
      const s = strengthFromRow(tr);
      const mg = suggestDose(rx, drug, w, age);
      if(mgIn && mg!=null){
        mgIn.value = String(mg);
        if(rx==='3HP' || rx==='1HP'){ mgIn.setAttribute('readonly','readonly'); } else { mgIn.removeAttribute('readonly'); }
      }
      if(diss && s>0 && mg!=null){
        const tabs = mg/s;
        const r = chooseDissolveRate(tabs);
        diss.value = String(r);
        if(rx==='3HP' || rx==='1HP'){ diss.setAttribute('readonly','readonly'); } else { diss.removeAttribute('readonly'); }
      }
    });
  }
  function safeHighlightTPT(rx){
    try{
      const {tab, liq} = tptTables();
      if(tab) $$('.rx-hilite', tab).forEach(el=> el.classList.remove('rx-hilite'));
      if(liq) $$('.rx-hilite', liq).forEach(el=> el.classList.remove('rx-hilite'));
      const map={H:'isoniazid', P:'rifapentine', R:'rifampicin'};
      const needs=new Set(String(rx||'').toUpperCase().split('').filter(c=> map[c]).map(c=> map[c]));
      [tab, liq].forEach(tbl=>{
        if(!tbl) return;
        $$('tbody tr', tbl).forEach(tr=>{
          const name=(tr.querySelector('td')?.textContent||'').toLowerCase();
          for(const n of needs){ if(name.includes(n)){ tr.classList.add('rx-hilite'); break; } }
        });
      });
    }catch(e){ console.warn('safeHighlightTPT error', e); }
  }
  function addTPTButton(){
    const sel = $('#tptRx') || document.querySelector('select[name*=tpt]');
    if(!sel || $('#btnAutoTPTAll')) return;
    const b = document.createElement('button');
    b.id='btnAutoTPTAll'; b.type='button'; b.className='btn btn-mini';
    b.textContent='ขนาดยาแนะนำ (TPT)';
    sel.insertAdjacentElement('afterend', b);
    b.addEventListener('click', ()=>{ updateTPTHints(); autofillTPTAll(); });
  }
  function wire(){
    addTPTButton();
    const sel = $('#tptRx');
    if(sel && !sel._v3f){ sel._v3f=true; sel.addEventListener('change', ()=>{ updateTPTHints(); safeHighlightTPT(sel.value); }); }
    ['#weight','#age'].forEach(id=>{ const el=$(id); if(el && !el._v3f){ el._v3f=true; el.addEventListener('input', updateTPTHints); } });
    setTimeout(()=>{ updateTPTHints(); safeHighlightTPT(sel?.value||''); }, 120);
    [500,1000,1600].forEach(t=> setTimeout(updateTPTHints, t));
  }
  if(document.readyState==='complete') wire(); else window.addEventListener('load', wire);
  setTimeout(wire, 600);
})();