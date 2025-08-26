
/* === TPTPatch v3h: single-source TPT autofill + hints + highlight (no duplicates) === */
(function(TPTPatch){
  if(window.__TPT_PATCH_V3H__) return; // avoid double-load
  window.__TPT_PATCH_V3H__ = true;

  const $  = (s,root=document)=> root.querySelector(s);
  const $$ = (s,root=document)=> Array.from(root.querySelectorAll(s));
  const num= (v)=>{ const n=parseFloat(v); return isNaN(n)?0:n; };

  // --- Locators ---
  function tptSelect(){ return $('#tptRx') || $('select[name*=tpt]'); }
  function weightInput(){ return $('#weight') || $('input[name*=weight]'); }
  function ageInput(){ return $('#age') || $('input[name*=age]'); }
  function recalcButton(){
    // any button with คำนวณ text
    return $$('button').find(b=> /คำนวณ/i.test(b.textContent||'')) || null;
  }
  function tptTables(){
    const tab = $('#tptTabTbl') || $('[data-tpt=tablet]');
    const liq = $('#tptLiqTbl') || $('[data-tpt=liquid]');
    return {tab, liq};
  }

  // --- Utilities ---
  function headerIndex(tbl, contains){
    if(!tbl) return -1;
    const head = $('thead tr', tbl) || $('tr', tbl);
    if(!head) return -1;
    const cells = Array.from(head.children);
    const key = String(contains).toLowerCase();
    for(let i=0;i<cells.length;i++){
      if((cells[i].textContent||'').toLowerCase().includes(key)) return i;
    }
    return -1;
  }
  function setCell(tbl, r, c, val, title=''){
    if(!tbl || c<0) return;
    const rows = $$('tbody tr', tbl); if(r<0||r>=rows.length) return;
    const tds = rows[r].children; if(c>=tds.length) return;
    tds[c].textContent = (val==null? '' : String(val));
    if(title) tds[c].title = title;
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

  // --- Regimen logic ---
  function suggestDose(rx, drug, w, age){
    const name = (drug||'').toLowerCase();
    // 3HP (weekly): INH 25 mg/kg (2–11y) or 15 mg/kg (>=12y), cap 900; RPT by weight bands
    if(rx==='3HP'){
      if(name.includes('isoniazid')){
        const perkg = (age>=12)?15:25;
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
    // 1HP (daily): INH 300, RPT 600
    if(rx==='1HP'){
      if(name.includes('isoniazid')) return 300;
      if(name.includes('rifapentine')) return 600;
      return null;
    }
    // Range regimens: 1HR, 3–4HR, 6–9H, 3–4R
    function cap(v, m){ return m? Math.min(v, m): v; }
    if(rx==='1HR' || rx==='3-4HR'){
      if(name.includes('isoniazid')){ const mid=(7*w + 15*w)/2; return Math.round(cap(mid,300)); }
      if(name.includes('rifampicin')){ const mid=(10*w + 20*w)/2; return Math.round(cap(mid,600)); }
      return null;
    }
    if(rx==='6-9H'){
      if(name.includes('isoniazid')){ const mid=(7*w + 15*w)/2; return Math.round(cap(mid,300)); }
      return null;
    }
    if(rx==='3-4R'){
      if(name.includes('rifampicin')){ const mid=(10*w + 20*w)/2; return Math.round(cap(mid,600)); }
      return null;
    }
    return null;
  }

  // --- Update suggestion column + highlight (TPT only) ---
  function updateHintsAndHighlight(){
    const sel = tptSelect(); if(!sel) return;
    const rx  = (sel.value||'').toUpperCase();
    const w   = num(weightInput()?.value);
    const age = num(ageInput()?.value);
    const {tab, liq} = tptTables(); if(!tab) return;

    // Suggestion column
    const nameCol = headerIndex(tab,'ยา');
    let suggCol   = headerIndex(tab,'คำแนะนำ');
    if(suggCol<0) suggCol = headerIndex(tab,'suggest');
    if(suggCol>=0){
      const rows = $$('tbody tr', tab);
      rows.forEach((tr,i)=>{
        const drug = (tr.children[nameCol>=0?nameCol:0]?.textContent||'').trim();
        const mg   = suggestDose(rx, drug, w, age);
        setCell(tab, i, suggCol, mg==null? '' : mg, mg==null? '' : `rx ${rx}`);
      });
    }

    // Highlight within TPT tables only
    $$('.rx-hilite', tab).forEach(el=> el.classList.remove('rx-hilite'));
    if(liq) $$('.rx-hilite', liq).forEach(el=> el.classList.remove('rx-hilite'));
    const needs = new Set();
    if(rx==='3HP' || rx==='1HP'){ needs.add('isoniazid'); needs.add('rifapentine'); }
    if(rx==='1HR' || rx==='3-4HR'){ needs.add('isoniazid'); needs.add('rifampicin'); }
    if(rx==='6-9H'){ needs.add('isoniazid'); }
    if(rx==='3-4R'){ needs.add('rifampicin'); }
    [tab, liq].forEach(tbl=>{
      if(!tbl) return;
      $$('tbody tr', tbl).forEach(tr=>{
        const name=(tr.querySelector('td')?.textContent||'').toLowerCase();
        for(const n of needs){ if(name.includes(n)){ tr.classList.add('rx-hilite'); break; } }
      });
    });
  }

  // --- Autofill mg/โดส + อัตราละลาย ลง input ---
  function autofillInputsFromHints(lockFixed=true){
    const sel = tptSelect(); if(!sel) return;
    const rx  = (sel.value||'').toUpperCase();
    const w   = num(weightInput()?.value);
    const age = num(ageInput()?.value);
    const {tab} = tptTables(); if(!tab) return;
    const rows = $$('tbody tr', tab);
    rows.forEach(tr=>{
      const drug = (tr.children[0]?.textContent||'').trim();
      const mgIn = $('input.mg', tr);
      const diss = $('input.diss', tr);
      const s    = strengthFromRow(tr);
      const mg   = suggestDose(rx, drug, w, age);
      if(mgIn && mg!=null){
        mgIn.value = String(mg);
        if(lockFixed && (rx==='3HP' || rx==='1HP')) mgIn.setAttribute('readonly','readonly');
        else mgIn.removeAttribute('readonly');
        mgIn.dispatchEvent(new Event('input',{bubbles:true}));
        mgIn.dispatchEvent(new Event('change',{bubbles:true}));
      }
      if(diss && s>0 && mg!=null){
        const tabs = mg/s;
        const r    = chooseDissolveRate(tabs);
        diss.value = String(r);
        if(lockFixed && (rx==='3HP' || rx==='1HP')) diss.setAttribute('readonly','readonly');
        else diss.removeAttribute('readonly');
        diss.dispatchEvent(new Event('input',{bubbles:true}));
        diss.dispatchEvent(new Event('change',{bubbles:true}));
      }
    });
  }

  // --- Button injection (TPT) ---
  function ensureTPTButton(){
    const anchor = tptSelect(); if(!anchor) return;
    if($('#btnAutoTPTAll')) return;
    const b = document.createElement('button');
    b.id='btnAutoTPTAll'; b.type='button'; b.className='btn btn-mini';
    b.textContent='ขนาดยาแนะนำ (TPT)';
    anchor.insertAdjacentElement('afterend', b);
    b.addEventListener('click', ()=>{ updateHintsAndHighlight(); autofillInputsFromHints(true); });
  }

  // --- Wiring ---
  
  // --- Header tooltip for 'คำแนะนำ mg/โดส' (always-on) ---
  function setHeaderTooltipTPT(){
    const {tab} = tptTables(); if(!tab) return;
    const ths = tab.querySelectorAll('thead th');
    let target = null;
    ths.forEach(th=>{
      const t = (th.textContent||'').trim();
      if(/คำแนะนำ\s*mg\/โดส/i.test(t) || /คำแนะนำ/i.test(t)) target = th;
    });
    if(!target) return;
    const lines = [
      'เกณฑ์แนะนำ (TPT):',
      '• 3HP (weekly x12): INH 25 mg/kg (อายุ 2–11y) หรือ 15 mg/kg (≥12 y), RPT 300/450/600/750/900 mg ตามน้ำหนัก',
      '   (≤14→300, 15–25→450, 26–32→600, 33–50→750, >50→900)',
      '• 1HP (daily): INH 300 mg + RPT 600 mg',
      '• 1HR (daily): INH + RIF',
      '• 3–4HR (daily): INH 7–15 mg/kg (max 300) + RIF 10–20 mg/kg (max 600)',
      '• 3–4R (daily): RIF 10–20 mg/kg (max 600)',
      '• 6–9H (daily): INH 7–15 mg/kg (max 300)'
    ];
    target.title = lines.join('\\n');
  }

  function wire(){
    ensureTPTButton();
    const sel = tptSelect();
    if(sel && !sel.__tptPatchSel){ sel.__tptPatchSel=true; sel.addEventListener('change', updateHintsAndHighlight); }
    const w=weightInput(), a=ageInput();
    if(w && !w.__tptPatchW){ w.__tptPatchW=true; w.addEventListener('input', updateHintsAndHighlight); }
    if(a && !a.__tptPatchA){ a.__tptPatchA=true; a.addEventListener('input', updateHintsAndHighlight); }
    // ติดกับปุ่ม "คำนวณ" ให้คำนวณแล้วอัปเดตคำแนะนำเสมอ
    const recalc = recalcButton();
    if(recalc && !recalc.__tptPatchCalc){
      recalc.__tptPatchCalc = true;
      recalc.addEventListener('click', ()=> setTimeout(updateHintsAndHighlight, 0));
    }
    // initial + delayed
    setTimeout(updateHintsAndHighlight, 120); setHeaderTooltipTPT();
    [400,900,1600].forEach(t=> setTimeout(updateHintsAndHighlight, t)); setHeaderTooltipTPT();
  }

  if(document.readyState==='complete') wire();
  else window.addEventListener('load', wire);
  setTimeout(wire, 600);

})(window.TPTPatch = window.TPTPatch || {});
