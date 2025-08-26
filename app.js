
// Helpers
function ceilStep(x, step){ const f=1/step; return Math.ceil(x*f)/f; }
function num(v){ const n=parseFloat(v); return isNaN(n)?0:n; }
function min(a,b){ return (a<b)?a:b; }

// Tooltip texts
const tipTreat = `First-line (mg/kg/day; max):
- Isoniazid 10–15 (max 300); High dose 15–20 (max 900)
- Rifampicin 10–20 (max 600)
- Pyrazinamide 30–40 (max 2000)
- Ethambutol 15–25 (max 1200; ไม่เกิน 25 mg/kg)`;
const tipTPT = `เกณฑ์แนะนำ (TPT):
- 3HP (weekly ×12): INH 25 mg/kg (อายุ 2–11 ปี) หรือ 15 mg/kg (≥12 ปี); 
  RPT 300/450/600/750/900 mg ตามน้ำหนัก
  (≤14 ปี→300, 15–25 ปี→450, 26–32 ปี→600, 33–50 ปี→750, >50 ปี→900)
- 1HP: INH 300 mg + RPT 600 mg (daily)
- 1HR: INH + RIF (daily)
- 3–4HR: INH 7–15 mg/kg (max 300) + RIF 10–20 mg/kg (max 600)
- 3–4R: RIF 10–20 mg/kg (max 600)
- 6–9H: INH 7–15 mg/kg (max 300)`;

document.addEventListener('DOMContentLoaded', ()=>{
  const t1=document.getElementById('tipTreatTabs'); if(t1) t1.setAttribute('title', tipTreat);
  const t2=document.getElementById('tipTreatLiq'); if(t2) t2.setAttribute('title', tipTreat);
  const t3=document.getElementById('tipTabs'); if(t3) t3.setAttribute('title', tipTPT);
  const t4=document.getElementById('tipLiq'); if(t4) t4.setAttribute('title', tipTPT);
});

// Elements
const els = {
  weight: document.getElementById('weight'),
  age: document.getElementById('age'),
  mode: document.getElementById('mode'),
  // Treat
  daysTreat: document.getElementById('daysTreat'),
  daysTreatBadge: document.getElementById('daysTreatBadge'),
  treatCard: document.getElementById('treatCard'),
  treatRangeBody: null,
  treatTabTBody: document.querySelector('#treatTabTbl tbody'),
  treatLiqTBody: document.querySelector('#treatLiqTbl tbody'),
  treatSumTBody: document.querySelector('#treatSumTbl tbody'),
  // TPT
  tptRx: document.getElementById('tptRx'),
  daysTPT: document.getElementById('daysTPT'),
  dosesBadge: document.getElementById('dosesBadge'),
  tptCard: document.getElementById('tptCard'),
  tptTabTBody: document.querySelector('#tptTabTbl tbody'),
  tptLiqTBody: document.querySelector('#tptLiqTbl tbody'),
  tptSumTBody: document.querySelector('#tptSumTbl tbody'),
  // wraps
  wrapDaysTreat: document.getElementById('wrapDaysTreat'),
  wrapDaysTPT: document.getElementById('wrapDaysTPT'),
  wrapTptRx: document.getElementById('wrapTptRx'),
};

// Data
const TREAT_TABS = [
  {name:"Isoniazid tab", strength:100, splitRule:"half_store", code:"INH"},
  {name:"Rifampicin cap", strength:300, splitRule:"capsule_full", code:"RIF300"},
  {name:"Rifampicin cap", strength:450, splitRule:"capsule_full", code:"RIF450"},
  {name:"Pyrazinamide tab", strength:500, splitRule:"half_store", code:"PZA"},
  {name:"Ethambutol tab", strength:400, splitRule:"no_store", code:"EMB400"},
  {name:"Ethambutol tab", strength:500, splitRule:"no_store", code:"EMB500"},
];
const TREAT_LIQS = [
  {name:"Isoniazid syrup", conc:10, bottle:30, code:"INH-LIQ"},
  {name:"Rifampicin syrup", conc:20, bottle:30, code:"RIF-LIQ"},
];

const TPT_TABS = [
  {name:"Isoniazid tab", strength:100, splitRule:"half_store", code:"INH"},
  {name:"Rifampicin tab", strength:300, splitRule:"capsule_full", code:"RIF300"},
  {name:"Rifampicin tab", strength:450, splitRule:"capsule_full", code:"RIF450"},
  {name:"Rifapentine tab", strength:150, splitRule:"tablet_full", code:"RPT150"},
];
const TPT_LIQS = [
  {name:"Isoniazid syrup", conc:10, bottle:30, code:"INH-LIQ"},
  {name:"Rifampicin syrup", conc:20, bottle:30, code:"RIF-LIQ"},
];

// Treatment Range
const TREAT_RANGE = [
  {drug:"Isoniazid", mmin:10, mmax:15, cap:300},
  {drug:"High-dose Isoniazid", mmin:15, mmax:20, cap:900},
  {drug:"Rifampicin", mmin:10, mmax:20, cap:600},
  {drug:"Pyrazinamide", mmin:30, mmax:40, cap:2000},
  {drug:"Ethambutol", mmin:15, mmax:25, cap:1200},
];
function renderTreatRange(){
  els.treatRangeBody = els.treatRangeBody || document.querySelector('#treatRangeTbl tbody');
  const w = num(els.weight.value);
  const body = els.treatRangeBody;
  if(!body) return;
  body.innerHTML = "";
  TREAT_RANGE.forEach(r=>{
    const minMg = w? Math.round(r.mmin*w) : 0;
    const maxMgRaw = w? Math.round(r.mmax*w) : 0;
    const maxMg = w? Math.min(maxMgRaw, r.cap) : 0;
    const tr = document.createElement('tr');
    const capHit = (w && maxMgRaw>r.cap);
    tr.innerHTML = `<td>${r.drug}</td>
      <td>${r.mmin}–${r.mmax}</td>
      <td>${r.cap}</td>
      <td>${minMg||""}</td>
      <td${capHit?' class="row-yellow"':''}>${maxMg||""}</td>`;
    body.appendChild(tr);
  });
}

// TPT ranges
const RANGED_RX = ["1HR","3-4HR","3-4R","6-9H"];
function tptRange(rx, code, w){
  if(!RANGED_RX.includes(rx)) return null;
  if((code==="INH")||(code==="INH-LIQ")){
    if(rx==="3-4R") return null;
    return {min:7*w, max:15*w, cap:300, drug:"INH"};
  }
  if(code.startsWith("RIF") || code==="RIF-LIQ"){
    if(rx==="6-9H") return null;
    return {min:10*w, max:20*w, cap:600, drug:"RIF"};
  }
  return null;
}

function applyRangeState(inputEl, hintEl, range){
}
/** Tooltip-only (no layout shift) */
function applyRangeStateTooltip(inputEl, range){
  inputEl.classList.remove('out-of-range');
  if(range){
    inputEl.setAttribute('title', `ช่วงแนะนำ: ${Math.round(range.min)}–${Math.round(Math.min(range.max, range.cap))} mg`);
    inputEl.placeholder = `${Math.round(range.min)}–${Math.round(Math.min(range.max, range.cap))}`;
  }else{
    const fixed = (['3HP','1HP'].includes(els.tptRx.value));
    inputEl.setAttribute('title', fixed ? 'Fixed dose' : '');
    inputEl.placeholder = fixed ? 'Fixed' : '';
  }
  const mg = parseFloat(inputEl.value || '');
  if(!mg || !range) return;
  if(mg < range.min || mg > range.max || mg > range.cap){
    inputEl.classList.add('out-of-range');
  }
}
function applyRangeState(inputEl, hintEl, range){

  inputEl.classList.remove('out-of-range');
  if(range){
    hintEl.textContent = `ช่วงแนะนำ: ${Math.round(range.min)}–${Math.round(min(range.max, range.cap))} mg`;
  }else{
    hintEl.textContent = (["3HP","1HP"].includes(els.tptRx.value)) ? "Fixed dose" : "";
  }
  const mg = num(inputEl.value);
  if(!mg || !range) return;
  if(mg < range.min || mg > range.max || mg > range.cap){
    inputEl.classList.add('out-of-range');
  }
}

// Helpers for doses/days
function totalTPDoses(){
  const rx = els.tptRx.value;
  const d = num(els.daysTPT.value);
  if(rx==='3HP'){
    const est = d? Math.ceil(d/7) : 12;
    return Math.min(12, est||12);
  }
  return d||0;
}
function treatDays(){ return num(els.daysTreat.value); }

function suggestTreat(code, w){
  if(code==="INH") return Math.min(Math.round(10*w), 300);
  if(code.startsWith("RIF")) return Math.min(Math.round(15*w), 600);
  if(code==="PZA") return Math.min(Math.round(35*w), 2000);
  if(code.startsWith("EMB")) return Math.min(Math.round(20*w), 1200);
  if(code==="INH-LIQ") return Math.min(Math.round(10*w), 300);
  if(code==="RIF-LIQ") return Math.min(Math.round(15*w), 600);
  return "";
}
function suggestTPT(rx, code, w, age){
  if(code==="RPT150"){
    if(rx==="1HP") return 600;
    if(rx==="3HP"){
      if(w<10) return "";
      if(w<=14) return 300;
      if(w<=25) return 450;
      if(w<=32) return 600;
      if(w<=50) return 750;
      return 900;
    }
    return "";
  }
  if(code.startsWith("RIF")){
    if(["1HR","3-4HR","3-4R"].includes(rx)){
      return Math.min(Math.round(15*w), 600);
    }
    return "";
  }
  if(code==="INH"){
    if(rx==="3HP"){
      const mg = Math.round(((num(els.age.value)>=12)?15:25)*w);
      return Math.min(mg, 900);
    }
    if(rx==="1HP") return 300;
    if(["1HR","3-4HR","6-9H"].includes(rx)){
      return Math.min(Math.round(10*w), 300);
    }
  }
  if(code==="INH-LIQ"){
    return suggestTPT(rx, "INH", w, num(els.age.value));
  }
  if(code==="RIF-LIQ"){
    return suggestTPT(rx, "RIF300", w, num(els.age.value));
  }
  return "";
}

// Render Treatment
function renderTreat(){
  const w = num(els.weight.value);
  const days = treatDays();
  els.daysTreatBadge.textContent = days? days : "—";
  renderTreatRange();

  // Tablets
  els.treatTabTBody.innerHTML = "";
  TREAT_TABS.forEach(d=>{
    const tr = document.createElement('tr');
    const splitTxt = (d.splitRule==="capsule_full")? "แคปซูลใช้เต็มเม็ด" : (d.splitRule==="half_store")? "หักได้/เก็บได้" : "หักได้แต่เหลือต้องทิ้ง";
    tr.innerHTML = `<td>${d.name}</td><td>${d.strength}</td><td>${splitTxt}</td>
      <td class="k suggest"></td>
      <td><input type="number" step="1" class="inp mg"/></td><td class="k tabsDay"></td><td class="k totalDays">${days||""}</td><td class="k totalTabs"></td>
      <td><input type="number" step="0.1" class="inp ratio" placeholder="mL/เม็ด"/></td><td class="k mlDay"></td><td class="k tabsMix"></td><td class="k waterMix"></td>`;

    const sugCell = tr.querySelector('.suggest');
    const rec = suggestTreat(d.code, w);
    sugCell.textContent = rec!==""? rec : "";

    const mgI = tr.querySelector('.mg'), ratioI = tr.querySelector('.ratio');
    const tdTabs = tr.querySelector('.tabsDay'), tdTotTabs = tr.querySelector('.totalTabs');
    const tdMl = tr.querySelector('.mlDay'), tdMix = tr.querySelector('.tabsMix'), tdWater = tr.querySelector('.waterMix');

    function recalc(){
      const mg = num(mgI.value), ratio = num(ratioI.value);
      const step = (d.splitRule==="half_store")? 0.5 : 1;
      const tabs = mg? ceilStep(mg/d.strength, step) : 0;
      tdTabs.textContent = tabs || "";
      const tot = (tabs && days)? tabs*days : 0;
      tdTotTabs.textContent = tot || "";
      const ml = (mg && ratio)? (mg*ratio/d.strength) : 0;
      tdMl.textContent = ml? ml.toFixed(2) : "";
      const tabsMix = mg? Math.ceil(mg/d.strength) : 0;
      tdMix.textContent = (ratio && tabsMix)? tabsMix : "";
      tdWater.textContent = (ratio && tabsMix)? (ratio*tabsMix).toFixed(1) : "";
      buildTreatSummary();
    }
    mgI.addEventListener('input', recalc);
    ratioI.addEventListener('input', recalc);
    els.treatTabTBody.appendChild(tr);
  });

  // Liquids
  els.treatLiqTBody.innerHTML = "";
  TREAT_LIQS.forEach(d=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${d.name}</td><td>${d.conc}</td><td>${d.bottle}</td>
      <td class="k suggest"></td><td><input type="number" step="1" class="inp mg"/></td><td class="k mlDay"></td><td class="k mlTot"></td><td class="k bottles"></td>`;

    const sugCell = tr.querySelector('.suggest');
    const rec = suggestTreat(d.code, w);
    sugCell.textContent = rec!==""? rec : "";

    const mgI = tr.querySelector('.mg');
    const tdMl = tr.querySelector('.mlDay'), tdTot = tr.querySelector('.mlTot'), tdBot = tr.querySelector('.bottles');
    function recalc(){
      const mg = num(mgI.value);
      const mlDay = mg? mg/d.conc : 0;
      tdMl.textContent = mlDay? mlDay.toFixed(2) : "";
      const mlTot = (mlDay && days)? mlDay*days : 0;
      tdTot.textContent = mlTot? mlTot.toFixed(1) : "";
      tdBot.textContent = mlTot? Math.ceil(mlTot/d.bottle) : "";
      buildTreatSummary();
    }
    mgI.addEventListener('input', recalc);
    els.treatLiqTBody.appendChild(tr);
  });

  buildTreatSummary();
}

// Render TPT
function renderTPT(){
  const w = num(els.weight.value), age = num(els.age.value), doses = totalTPDoses();
  els.dosesBadge.textContent = doses? doses : "—";

  // Tablets
  els.tptTabTBody.innerHTML = "";
  TPT_TABS.forEach(d=>{
    const tr = document.createElement('tr');
    const splitTxt = (d.splitRule==="capsule_full")? "แคปซูลใช้เต็มเม็ด" : (d.splitRule==="half_store")? "หักได้/เก็บได้" : "ใช้เต็มเม็ด";
    tr.dataset.code = d.code;
    tr.innerHTML = `<td>${d.name}</td><td>${d.strength}</td><td>${splitTxt}</td>
      <td class="k suggest"></td>
      <td class="flex-col"><input type="number" step="1" class="inp mg"/><div class="help hint"></div></td>
      <td class="k tabsDose"></td><td class="k doses">${doses||""}</td><td class="k totalTabs"></td>
      <td><input type="number" step="0.1" class="inp ratio" placeholder="mL/เม็ด"/></td><td class="k mlDose"></td><td class="k tabsMix"></td><td class="k waterMix"></td>`;

    const sug = tr.querySelector('.suggest');
    sug.textContent = suggestTPT(els.tptRx.value, d.code, w, age) || "";

    const mgI = tr.querySelector('.mg'), ratioI = tr.querySelector('.ratio');
    const tdTabsDose = tr.querySelector('.tabsDose'), tdTotTabs = tr.querySelector('.totalTabs');

    function recalc(){
      const range = tptRange(els.tptRx.value, d.code, w);
      applyRangeStateTooltip(mgI, range);

      const mg = num(mgI.value), ratio = num(ratioI.value);
      const step = (d.splitRule==="half_store")? 0.5 : 1;
      const tabsDose = mg? ceilStep(mg/d.strength, step) : 0;
      tdTabsDose.textContent = tabsDose || "";
      const tot = (tabsDose && doses)? tabsDose*doses : 0;
      tr.querySelector('.doses').textContent = doses||"";
      tdTotTabs.textContent = tot || "";

      const mlDose = (mg && ratio)? (mg*ratio/d.strength) : 0;
      tr.querySelector('.mlDose').textContent = mlDose? mlDose.toFixed(2) : "";
      const tabsMix = mg? Math.ceil(mg/d.strength) : 0;
      tr.querySelector('.tabsMix').textContent = (ratio && tabsMix)? tabsMix : "";
      const waterMix = (ratio && tabsMix)? ratio*tabsMix : 0;
      tr.querySelector('.waterMix').textContent = waterMix || "";
      buildTptSummary();
    }
    mgI.addEventListener('input', recalc);
    ratioI.addEventListener('input', recalc);
    els.tptTabTBody.appendChild(tr);
  });

  // Liquids
  els.tptLiqTBody.innerHTML = "";
  TPT_LIQS.forEach(d=>{
    const tr = document.createElement('tr');
    tr.dataset.code = d.code;
    tr.innerHTML = `<td>${d.name}</td><td>${d.conc}</td><td>${d.bottle}</td>
      <td class="k suggest"></td>
      <td class="flex-col"><input type="number" step="1" class="inp mg"/><div class="help hint"></div></td>
      <td class="k mlDose"></td><td class="k mlTot"></td><td class="k bottles"></td>`;

    const sug = tr.querySelector('.suggest');
    sug.textContent = suggestTPT(els.tptRx.value, d.code, w, age) || "";

    const mgI = tr.querySelector('.mg');

    function recalc(){
      const range = tptRange(els.tptRx.value, d.code, w);
      applyRangeStateTooltip(mgI, range);

      const mg = num(mgI.value);
      const mlDose = mg? mg/d.conc : 0;
      tr.querySelector('.mlDose').textContent = mlDose? mlDose.toFixed(2) : "";
      const doses = totalTPDoses();
      const mlTot = mlDose && doses ? mlDose*doses : 0;
      tr.querySelector('.mlTot').textContent = mlTot? mlTot.toFixed(1) : "";
      tr.querySelector('.bottles').textContent = mlTot? Math.ceil(mlTot/d.bottle) : "";
      buildTptSummary();
    }
    mgI.addEventListener('input', recalc);
    els.tptLiqTBody.appendChild(tr);
  });

  applyTptHighlights();
  buildTptSummary();
}

function applyTptHighlights(){
  const rx = els.tptRx.value;
  const hasINH = ["3HP","1HP","1HR","3-4HR","6-9H"].includes(rx);
  const hasRIF = ["1HR","3-4HR","3-4R"].includes(rx);
  const hasRPT = ["3HP","1HP"].includes(rx);
  [...els.tptTabTBody.querySelectorAll('tr')].forEach(tr=>{
    tr.classList.remove('row-yellow');
    const code = tr.dataset.code;
    if((hasINH && code==="INH")||(hasRIF && (code==="RIF300"||code==="RIF450"))||(hasRPT && code==="RPT150")){
      tr.classList.add('row-yellow');
    }
  });
  [...els.tptLiqTBody.querySelectorAll('tr')].forEach(tr=>{
    tr.classList.remove('row-yellow');
    const code = tr.dataset.code;
    if((hasINH && code==="INH-LIQ")||(hasRIF && code==="RIF-LIQ")){
      tr.classList.add('row-yellow');
    }
  });
}

// Summaries
function buildTreatSummary(){
  const days = treatDays();
  const body = els.treatSumTBody;
  body.innerHTML='';
  let count=0;

  // Tablets
  [...els.treatTabTBody.querySelectorAll('tr')].forEach(tr=>{
    const name = tr.children[0].textContent;
    const mg = num(tr.querySelector('.mg').value);
    if(!mg) return;
    const ratio = num(tr.querySelector('.ratio').value);
    const tabsDay = num(tr.querySelector('.tabsDay').textContent);
    const totalTabs = num(tr.querySelector('.totalTabs').textContent);
    const mlDay = num(tr.querySelector('.mlDay').textContent);
    const tabsMix = num(tr.querySelector('.tabsMix').textContent);
    const waterMix = num(tr.querySelector('.waterMix').textContent);

    const trS = document.createElement('tr');
    if(ratio){
      const how = `${name}: ต้องการ ${mg} mg/วัน, ละลายที่ ${ratio} mL/เม็ด → เตรียมยา ${tabsMix} เม็ด ในน้ำ ${waterMix} mL และให้ ${mlDay.toFixed(2)} mL/วัน → จ่ายทั้งหมด ${totalTabs||0} เม็ด (รวม ${days||0} วัน)`;
      trS.classList.add('row-green');
      trS.innerHTML = `<td>${name}</td><td>${mlDay.toFixed(2)} mL/วัน</td><td>${totalTabs||0} เม็ด</td><td>${how}</td>`;
    }else{
      const how = `${name}: ต้องการ ${mg} mg/วัน → ใช้ ${tabsDay||0} เม็ด/วัน × ${days||0} วัน → จ่ายทั้งหมด ${totalTabs||0} เม็ด`;
      trS.innerHTML = `<td>${name}</td><td>${tabsDay||0} เม็ด/วัน</td><td>${totalTabs||0} เม็ด</td><td>${how}</td>`;
    }
    body.appendChild(trS); count++;
  });

  // Liquids
  [...els.treatLiqTBody.querySelectorAll('tr')].forEach(tr=>{
    const name = tr.children[0].textContent;
    const mg = num(tr.querySelector('.mg').value);
    if(!mg) return;
    const mlDay = num(tr.querySelector('.mlDay').textContent);
    const mlTot = num(tr.querySelector('.mlTot').textContent);
    const bottles = num(tr.querySelector('.bottles').textContent);
    const how = `${name}: กิน ${mlDay.toFixed(2)} mL/วัน × ${days||0} วัน = ${mlTot.toFixed(1)||0} mL → จ่ายทั้งหมด ${bottles||0} ขวด`;
    const trS = document.createElement('tr');
    trS.classList.add('row-blue');
    trS.innerHTML = `<td>${name}</td><td>${mlDay.toFixed(2)} mL/วัน</td><td>${bottles||0} ขวด</td><td>${how}</td>`;
    body.appendChild(trS); count++;
  });

  if(count===0){ body.innerHTML = '<tr><td colspan="4" style="color:#6b7280">— ยังไม่มีรายการ —</td></tr>'; }
}

function buildTptSummary(){
  const doses = totalTPDoses();
  const body = els.tptSumTBody;
  body.innerHTML='';
  let count=0;

  // Tablets
  [...els.tptTabTBody.querySelectorAll('tr')].forEach(tr=>{
    const name = tr.children[0].textContent;
    const mg = num(tr.querySelector('.mg').value);
    if(!mg) return;
    const ratio = num(tr.querySelector('.ratio').value);
    const tabsDose = num(tr.querySelector('.tabsDose').textContent);
    const totalTabs = num(tr.querySelector('.totalTabs').textContent);
    const mlDose = num(tr.querySelector('.mlDose').textContent);
    const tabsMix = num(tr.querySelector('.tabsMix').textContent);
    const waterMix = num(tr.querySelector('.waterMix').textContent);

    const trS = document.createElement('tr');
    if(ratio){
      const how = `${name}: ต้องการ ${mg} mg/โดส, ละลายที่ ${ratio} mL/เม็ด → เตรียมยา ${tabsMix} เม็ด ในน้ำ ${waterMix} mL และให้ ${mlDose.toFixed(2)} mL/โดส → จ่ายทั้งหมด ${totalTabs||0} เม็ด`;
      trS.classList.add('row-green');
      trS.innerHTML = `<td>${name}</td><td>${mlDose.toFixed(2)} mL/โดส</td><td>${totalTabs||0} เม็ด</td><td>${how}</td>`;
    }else{
      const how = `${name}: ต้องการ ${mg} mg/โดส → ใช้ ${tabsDose||0} เม็ด/โดส × ${doses||0} โดส → จ่ายทั้งหมด ${totalTabs||0} เม็ด`;
      trS.innerHTML = `<td>${name}</td><td>${tabsDose||0} เม็ด/โดส</td><td>${totalTabs||0} เม็ด</td><td>${how}</td>`;
    }
    body.appendChild(trS); count++;
  });

  // Liquids
  [...els.tptLiqTBody.querySelectorAll('tr')].forEach(tr=>{
    const name = tr.children[0].textContent;
    const mg = num(tr.querySelector('.mg').value);
    if(!mg) return;
    const mlDose = num(tr.querySelector('.mlDose').textContent);
    const mlTot = num(tr.querySelector('.mlTot').textContent);
    const bottles = num(tr.querySelector('.bottles').textContent);
    const how = `${name}: กิน ${mlDose.toFixed(2)} mL/โดส × ${doses||0} โดส = ${mlTot.toFixed(1)||0} mL → จ่ายทั้งหมด ${bottles||0} ขวด`;
    const trS = document.createElement('tr');
    trS.classList.add('row-blue');
    trS.innerHTML = `<td>${name}</td><td>${mlDose.toFixed(2)} mL/โดส</td><td>${bottles||0} ขวด</td><td>${how}</td>`;
    body.appendChild(trS); count++;
  });

  if(count===0){ body.innerHTML = '<tr><td colspan="4" style="color:#6b7280">— ยังไม่มีรายการ —</td></tr>'; }
}

// Mode switching
function applyMode(){
  const m = els.mode.value;
  if(m==='TREAT'){
    els.treatCard.classList.remove('hide');
    els.tptCard.classList.add('hide');
    els.wrapDaysTreat.classList.remove('hide');
    els.wrapTptRx.classList.add('hide');
    els.wrapDaysTPT.classList.add('hide');
  }else{
    els.treatCard.classList.add('hide');
    els.tptCard.classList.remove('hide');
    els.wrapDaysTreat.classList.add('hide');
    els.wrapTptRx.classList.remove('hide');
    els.wrapDaysTPT.classList.remove('hide');
  }
}

document.getElementById('recalcBtn').addEventListener('click', ()=>{ renderTreat(); renderTPT(); });
['weight','age','daysTreat','daysTPT','tptRx'].forEach(id=>{
  const el = document.getElementById(id);
  el.addEventListener('input', ()=>{ renderTreat(); renderTPT(); });
  el.addEventListener('change', ()=>{ renderTreat(); renderTPT(); });
});
document.getElementById('clearBtn').addEventListener('click', ()=>{
  ['weight','age','daysTreat','daysTPT'].forEach(id=> document.getElementById(id).value="");
  // clear tables
  ['treatRangeTbl','treatTabTbl','treatLiqTbl','tptTabTbl','tptLiqTbl'].forEach(tblId=>{
    const tb = document.querySelector('#'+tblId+' tbody'); if(tb) tb.innerHTML='';
  });
  document.getElementById('treatSumTbl').querySelector('tbody').innerHTML='<tr><td colspan="4" style="color:#6b7280">— ยังไม่มีรายการ —</td></tr>';
  document.getElementById('tptSumTbl').querySelector('tbody').innerHTML='<tr><td colspan="4" style="color:#6b7280">— ยังไม่มีรายการ —</td></tr>';
  els.dosesBadge.textContent='—';
});
els.mode.addEventListener('change', applyMode);

// Initial
applyMode();
renderTreat();
renderTPT();


// === v27: placeholders (min–max mg/day), split-aware suggestion, popovers, range validation (Treat & TPT) ===
(function(){
  function num(v){ const n=parseFloat(v); return isNaN(n)?0:n; }
  function codeFromRow(tr){
    const name = (tr.querySelector('td')?.textContent || '').toLowerCase();
    if(name.includes('isoniazid')) return 'INH';
    if(name.includes('rifampicin')) return 'RIF';
    if(name.includes('pyrazinamide')) return 'PZA';
    if(name.includes('ethambutol')) return 'EMB';
    if(name.includes('rifapentine')) return 'PTN';
    return '';
  }
  function treatRange(code,w){
    if(!w) return null;
    if(code==='INH') return {min:10*w, max:15*w, cap:300, label:'Isoniazid'};
    if(code==='RIF') return {min:10*w, max:20*w, cap:600, label:'Rifampicin'};
    if(code==='PZA') return {min:30*w, max:40*w, cap:2000, label:'Pyrazinamide'};
    if(code==='EMB') return {min:15*w, max:25*w, cap:1200, label:'Ethambutol'};
    return null;
  }
  function tptRange(rx, code, w){
    const ranged = ["1HR","3-4HR","3-4R","6-9H"];
    if(ranged.indexOf(rx)===-1) return null;
    if(code==='INH'){ if(rx==='3-4R') return null; return {min:7*w, max:15*w, cap:300, label:'Isoniazid'}; }
    if(code==='RIF'){ if(rx==='6-9H') return null; return {min:10*w, max:20*w, cap:600, label:'Rifampicin'}; }
    return null;
  }
  function splitStepFromRow(tr){
    try{
      const td = tr.querySelectorAll('td')[2];
      const t = (td ? td.textContent : '').trim();
      if(/แคปซูล/.test(t)) return 1;
      if(/หักได้\/เก็บได้/.test(t)) return 0.5;
      if(/เหลือต้องทิ้ง/.test(t)) return 1;
    }catch(e){}
    return 1;
  }
  function getStrengthFromRow(tr){
    // try to read the cell labeled "ความแรง (mg)": usually next to the name column
    const tds = tr.querySelectorAll('td');
    let best=0;
    for(const td of tds){
      const v = parseFloat((td.textContent||'').replace(/[^\d.]/g,''));
      if(!isNaN(v) && v>0 && v<=2000){
        // heuristic: prefer common strengths
        if(v in {50:1,100:1,150:1,300:1,400:1,450:1,500:1,600:1}){ best=v; break; }
        best=v;
      }
    }
    if(tr.dataset && tr.dataset.strength){
      const vv=parseFloat(tr.dataset.strength); if(!isNaN(vv) && vv>0) best=vv;
    }
    return best||0;
  }
  function chooseSuggested(min,max,cap,strength,step){
    const cappedMax = Math.min(max, cap||Infinity);
    const mid = (min + cappedMax)/2;
    step = (!step || step<=0)?1:step;
    if(strength && strength>0){
      const inc = strength*step;
      const kMin = Math.ceil(min/inc);
      const kMax = Math.floor(cappedMax/inc);
      if(kMax >= kMin){
        let best = null, bestDiff = Infinity, bestK = null;
        for(let k=kMin; k<=kMax; k++){
          const mg = k*inc;
          const diff = Math.abs(mg - mid);
          if(diff < bestDiff){ best = mg; bestDiff = diff; bestK = k; }
        }
        if(best !== null){ 
          // Attach lastReason to window for the row caller to read immediately
          window.__lastSuggest = { type:'divisible', mg: Math.round(best), k: bestK, inc: inc, strength: strength, step: step, mid: mid };
          return Math.round(best);
        }
      }
    }
    window.__lastSuggest = { type:'midpoint', mg: Math.round(mid), mid: mid, min:min, max:cappedMax };
    return Math.round(mid);
  }
  function suggestReason(rowLabel, min, max, cap, strength, step, sugVal){
    const last = window.__lastSuggest || {};
    if(last.type==='divisible' && typeof last.k==='number' && strength){
      const tabs = last.k * step; // number of tablets in step units (e.g., 0.5 tab steps)
      // Render tablets as decimal (e.g., 1.5 เม็ด)
      return `เลือก ${sugVal} mg/วัน (ลงตัวกับ ${tabs} เม็ด ขนาด ${strength} mg)`;
    }
    // midpoint
    const cappedMax = Math.min(max, cap||Infinity);
    return `เลือก ${sugVal} mg/วัน (ค่าเฉลี่ยของช่วง ${Math.round(min)}–${Math.round(cappedMax)} mg)`;
  }
  function setupLongPress(el, textProvider){
    let timer=null; const pop=document.getElementById('popoverTip'); if(!pop) return;
    const show=(txt)=>{
      if(!txt) return;
      pop.textContent = txt; pop.classList.remove('hide');
      const r=el.getBoundingClientRect();
      const left=Math.min(window.innerWidth-280, Math.max(8, r.left));
      const top =Math.max(8, r.top-20);
      pop.style.left=left+'px'; pop.style.top=top+'px';
    };
    const hide=()=>{ pop.classList.add('hide'); };
    const start=()=>{ clearTimeout(timer); timer=setTimeout(()=>show(textProvider()), 450); };
    const cancel=()=>{ clearTimeout(timer); hide(); };
    el.addEventListener('touchstart', start, {passive:true});
    el.addEventListener('mousedown', start);
    ['touchend','touchcancel','mouseup','mouseleave','blur','scroll'].forEach(ev=> el.addEventListener(ev, cancel));
  }
  function applyPlaceholdersSuggestAndPopover(){
    const w = num(document.getElementById('weight')?.value);
    const rxSel = document.getElementById('tptRx'); const rx = rxSel? rxSel.value : '';

    // Treatment tables
    ['#treatTabTbl','#treatLiqTbl'].forEach(sel=>{
      document.querySelectorAll(sel+' tbody tr').forEach(tr=>{
        const code = codeFromRow(tr);
        const r = treatRange(code, w);
        tr.querySelectorAll('input.mg').forEach(inp=>{
          if(r){
            const min = Math.round(r.min), max = Math.round(Math.min(r.max, r.cap));
            inp.placeholder = `${min}–${max}`;
            const strength = getStrengthFromRow(tr);
            const step = splitStepFromRow(tr);
            const sugVal = chooseSuggested(min, max, r.cap, strength, step);
            const sugCell = tr.querySelector('.suggest');
            if(sugCell){ sugCell.textContent = sugVal? String(sugVal) : ''; sugCell.title = suggestReason(r.label, r.min||min, r.max||max, r.cap, strength, step, sugVal); }
            setupLongPress(inp, ()=> `${r.label}: ช่วงแนะนำ ${min}–${max} mg/day (Max ${r.cap})`);
            // out-of-range flag
            let note = inp.parentElement && inp.parentElement.querySelector('.note');
            if(!note){ note=document.createElement('span'); note.className='note'; inp.parentElement && inp.parentElement.appendChild(note); }
            const mg = num(inp.value); inp.classList.remove('out-of-range'); note.textContent='';
            if(mg && (mg<r.min || mg>r.max || mg>r.cap)){ inp.classList.add('out-of-range'); note.textContent='นอกช่วงแนะนำ'; }
          }
        });
      });
    });

    // TPT tables
    ['#tptTabTbl','#tptLiqTbl'].forEach(sel=>{
      document.querySelectorAll(sel+' tbody tr').forEach(tr=>{
        const code = codeFromRow(tr);
        const r = tptRange(rx, code, w);
        tr.querySelectorAll('input.mg').forEach(inp=>{
          if(r){
            const min = Math.round(r.min), max = Math.round(Math.min(r.max, r.cap));
            inp.placeholder = `${min}–${max}`;
            const strength = getStrengthFromRow(tr);
            const step = splitStepFromRow(tr);
            const sugVal = chooseSuggested(min, max, r.cap, strength, step);
            const sugCell = tr.querySelector('.suggest');
            if(sugCell){ sugCell.textContent = sugVal? String(sugVal) : ''; sugCell.title = suggestReason(r.label, r.min||min, r.max||max, r.cap, strength, step, sugVal); }
            setupLongPress(inp, ()=> `${r.label}: ช่วงแนะนำ ${min}–${max} mg/day (Max ${r.cap})`);
            // out-of-range flag
            let note = inp.parentElement && inp.parentElement.querySelector('.note');
            if(!note){ note=document.createElement('span'); note.className='note'; inp.parentElement && inp.parentElement.appendChild(note); }
            const mg = num(inp.value); inp.classList.remove('out-of-range'); note.textContent='';
            if(mg && (mg<r.min || mg>r.max || mg>r.cap)){ inp.classList.add('out-of-range'); note.textContent='นอกช่วงแนะนำ'; }
          }else{
            // fixed dose: show fixed hint
            inp.placeholder = inp.placeholder || 'Fixed dose';
          }
        });
      });
    });
  }
  window.addEventListener('load', applyPlaceholdersSuggestAndPopover);
  document.addEventListener('input', e=>{
    if(e.target && e.target.matches('#weight,#age,#daysTreat,#daysTPT,#tptRx, #treatTabTbl input.mg, #treatLiqTbl input.mg, #tptTabTbl input.mg, #tptLiqTbl input.mg')){
      applyPlaceholdersSuggestAndPopover();
    }
  });
  setTimeout(applyPlaceholdersSuggestAndPopover, 600);
  setTimeout(applyPlaceholdersSuggestAndPopover, 1200);
})();



// === v27a: enforce suggested mg/day as single value (not range) + title reason; ensure placeholders are min–max ===
(function(){
  function num(v){ const n=parseFloat(v); return isNaN(n)?0:n; }
  function codeFromRow(tr){
    const name = (tr.querySelector('td')?.textContent || '').toLowerCase();
    if(name.includes('isoniazid')) return 'INH';
    if(name.includes('rifampicin')) return 'RIF';
    if(name.includes('pyrazinamide')) return 'PZA';
    if(name.includes('ethambutol')) return 'EMB';
    if(name.includes('rifapentine')) return 'PTN';
    return '';
  }
  function treatRange(code,w){
    if(!w) return null;
    if(code==='INH') return {min:10*w, max:15*w, cap:300, label:'Isoniazid'};
    if(code==='RIF') return {min:10*w, max:20*w, cap:600, label:'Rifampicin'};
    if(code==='PZA') return {min:30*w, max:40*w, cap:2000, label:'Pyrazinamide'};
    if(code==='EMB') return {min:15*w, max:25*w, cap:1200, label:'Ethambutol'};
    return null;
  }
  function tptRange(rx, code, w){
    const ranged = ["1HR","3-4HR","3-4R","6-9H"];
    if(ranged.indexOf(rx)===-1) return null;
    if(code==='INH'){ if(rx==='3-4R') return null; return {min:7*w, max:15*w, cap:300, label:'Isoniazid'}; }
    if(code==='RIF'){ if(rx==='6-9H') return null; return {min:10*w, max:20*w, cap:600, label:'Rifampicin'}; }
    return null;
  }
  function splitStepFromRow(tr){
    try{
      const td = tr.querySelectorAll('td')[2];
      const t = (td ? td.textContent : '').trim();
      if(/แคปซูล/.test(t)) return 1;
      if(/หักได้\/เก็บได้/.test(t)) return 0.5;
      if(/เหลือต้องทิ้ง/.test(t)) return 1;
    }catch(e){}
    return 1;
  }
  function getStrengthFromRow(tr){
    const tds = tr.querySelectorAll('td'); let best=0;
    for(const td of tds){
      const v = parseFloat((td.textContent||'').replace(/[^\d.]/g,''));
      if(!isNaN(v) && v>0 && v<=2000){
        if(v in {50:1,100:1,150:1,300:1,400:1,450:1,500:1,600:1}){ best=v; break; }
        best=v;
      }
    }
    if(tr.dataset && tr.dataset.strength){
      const vv=parseFloat(tr.dataset.strength); if(!isNaN(vv) && vv>0) best=vv;
    }
    return best||0;
  }
  function chooseSuggested(min,max,cap,strength,step){
    const cappedMax = Math.min(max, cap||Infinity);
    const mid = (min + cappedMax)/2;
    step = (!step || step<=0)?1:step;
    if(strength && strength>0){
      const inc = strength*step;
      const kMin = Math.ceil(min/inc);
      const kMax = Math.floor(cappedMax/inc);
      if(kMax >= kMin){
        let best = null, bestDiff = Infinity, bestK=null;
        for(let k=kMin; k<=kMax; k++){
          const mg = k*inc;
          const diff = Math.abs(mg - mid);
          if(diff < bestDiff){ best = mg; bestDiff = diff; bestK=k; }
        }
        if(best !== null){
          window.__lastSuggest = { type:'divisible', mg: Math.round(best), k: bestK, inc: strength*step, strength, step, mid };
          return Math.round(best);
        }
      }
    }
    window.__lastSuggest = { type:'midpoint', mg: Math.round(mid), mid, min, max: cappedMax };
    return Math.round(mid);
  }
  function reasonText(min,max,cap,strength,step,sug){
    const last = window.__lastSuggest || {};
    if(last.type==='divisible' && last.k){
      const tabs = last.k * step;
      return `เลือก ${sug} mg/วัน (ลงตัวกับ ${tabs} เม็ด ขนาด ${strength} mg)`;
    }
    const cappedMax = Math.min(max, cap||Infinity);
    return `เลือก ${sug} mg/วัน (ค่าเฉลี่ยของช่วง ${Math.round(min)}–${Math.round(cappedMax)} mg)`;
  }
  function enforceSuggest(){
    const w = num(document.getElementById('weight')?.value);
    const rxSel = document.getElementById('tptRx'); const rx = rxSel? rxSel.value: '';
    // Treatment
    ['#treatTabTbl','#treatLiqTbl'].forEach(sel=>{
      document.querySelectorAll(sel+' tbody tr').forEach(tr=>{
        const code = codeFromRow(tr); const r = treatRange(code, w); if(!r) return;
        const inp = tr.querySelector('input.mg'); if(!inp) return;
        const min = Math.round(r.min), max = Math.round(Math.min(r.max, r.cap));
        inp.placeholder = `${min}–${max}`;
        const strength = getStrengthFromRow(tr); const step = splitStepFromRow(tr);
        const sug = chooseSuggested(min,max,r.cap,strength,step);
        const sugCell = tr.querySelector('.suggest');
        if(sugCell){ sugCell.textContent = String(sug); sugCell.title = reasonText(min,max,r.cap,strength,step,sug); }
      });
    });
    // TPT
    ['#tptTabTbl','#tptLiqTbl'].forEach(sel=>{
      document.querySelectorAll(sel+' tbody tr').forEach(tr=>{
        const code = codeFromRow(tr); const r = tptRange(rx, code, w);
        const inp = tr.querySelector('input.mg'); if(!inp) return;
        if(r){
          const min = Math.round(r.min), max = Math.round(Math.min(r.max, r.cap));
          inp.placeholder = `${min}–${max}`;
          const strength = getStrengthFromRow(tr); const step = splitStepFromRow(tr);
          const sug = chooseSuggested(min,max,r.cap,strength,step);
          const sugCell = tr.querySelector('.suggest');
          if(sugCell){ sugCell.textContent = String(sug); sugCell.title = reasonText(min,max,r.cap,strength,step,sug); }
        }else{
          inp.placeholder = inp.placeholder || 'Fixed dose';
        }
      });
    });
  }
  window.addEventListener('load', enforceSuggest);
  document.addEventListener('input', e=>{
    if(e.target && e.target.matches('#weight,#age,#daysTreat,#daysTPT,#tptRx')) enforceSuggest();
  });
  setTimeout(enforceSuggest, 600);
  setTimeout(enforceSuggest, 1200);
})();


function updateTPTDoseSuggestions(){
  const rx = (document.getElementById('tptRx')?.value||'').toUpperCase();
  const w = parseFloat(document.getElementById('weight')?.value||'')||0;
  const age = parseFloat(document.getElementById('age')?.value||'')||0;
  // clear all first
  document.querySelectorAll('#tptTabTbl tbody tr').forEach(tr=>{
    const s = tr.querySelector('.suggest');
    if(s) s.textContent = '';
  });
  if(rx==='3HP'){
    document.querySelectorAll('#tptTabTbl tbody tr').forEach(tr=>{
      const name=(tr.querySelector('td')?.textContent||'').toLowerCase();
      const s = tr.querySelector('.suggest'); if(!s) return;
      if(name.includes('isoniazid')){
        const perkg = (age>=12)? 15 : 25;
        const mg = Math.min(Math.round(perkg*w), 900);
        s.textContent = mg.toString();
        s.title = `แนะนำจากอายุ ${age} ปี → ${perkg} mg/kg × น้ำหนัก ${w} kg (≤900 mg)`;
      } else if(name.includes('rifapentine')){
        let mg = 900;
        if(w<=14) mg=300;
        else if(w<=25) mg=450;
        else if(w<=32) mg=600;
        else if(w<=50) mg=750;
        else mg=900;
        s.textContent = mg.toString();
        s.title = `แนะนำตามน้ำหนัก ${w} kg (ช่วง ≤14:300, ≤25:450, ≤32:600, ≤50:750, >50:900 mg)`;
      }
    });
  }
}

(function(){
  function hookTPTChange(){
    const rxSel=document.getElementById('tptRx');
    const w=document.getElementById('weight'); const a=document.getElementById('age');
    if(rxSel){ rxSel.addEventListener('change', ()=>{ highlightRegimenRows(rxSel.value); updateTPTDoseSuggestions(); }); }
    if(w){ w.addEventListener('input', updateTPTDoseSuggestions); }
    if(a){ a.addEventListener('input', updateTPTDoseSuggestions); }
    // initial
    if(rxSel){ highlightRegimenRows(rxSel.value); }
    updateTPTDoseSuggestions();
  }
  if(document.readyState==='complete') hookTPTChange();
  else window.addEventListener('load', hookTPTChange);
  setTimeout(hookTPTChange, 600);
})();


/** Highlight rows by regimen code letters (H=isoniazid, P=rifapentine, R=rifampicin) */
function highlightRegimenRows(rx){
  try{
    document.querySelectorAll('.rx-hilite').forEach(el=>el.classList.remove('rx-hilite'));
    const map={H:'isoniazid',P:'rifapentine',R:'rifampicin'};
    const needs=new Set();
    (String(rx).toUpperCase()).split('').forEach(ch=>{ if(map[ch]) needs.add(map[ch]); });
    ['#tptTabTbl','#tptLiqTbl'].forEach(sel=>{
      const tbl=document.querySelector(sel); if(!tbl) return;
      tbl.querySelectorAll('tbody tr').forEach(tr=>{
        const name=(tr.children[0]?.textContent||'').toLowerCase();
        for(const n of needs){ if(name.includes(n)){ tr.classList.add('rx-hilite'); break; } }
      });
    });
  }catch(e){ console.warn('highlightRegimenRows failed', e); }
}


/** Print only the summary table by id */
function printSummary(targetId){
  const el = document.getElementById(targetId);
  if(!el) return;
  const holder=document.createElement('div'); holder.id='printTarget';
  holder.appendChild(el.cloneNode(true));
  document.body.appendChild(holder);
  window.print();
  holder.remove();
}

document.addEventListener('DOMContentLoaded', ()=>{
  const b1=document.getElementById('btnPrintTreat');
  const b2=document.getElementById('btnPrintTPT');
  if(b1) b1.addEventListener('click', ()=> printSummary('treatSumTbl'));
  if(b2) b2.addEventListener('click', ()=> printSummary('tptSumTbl'));
});


/* === Autofill buttons & logic (Treatment & TPT) === */
(function(){
  function num(v){ const n=parseFloat(v); return isNaN(n)?0:n; }
  function $(s){ return document.querySelector(s); }
  function $all(s){ return Array.from(document.querySelectorAll(s)); }
  function fire(el){ if(!el) return; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }

  // Detect table drug code & common strength/split rules
  function codeFromRow(tr){
    const name=(tr.querySelector('td')?.textContent||'').toLowerCase();
    if(name.includes('isoniazid')) return 'INH';
    if(name.includes('rifampicin')) return 'RIF';
    if(name.includes('pyrazinamide')) return 'PZA';
    if(name.includes('ethambutol')) return 'EMB';
    if(name.includes('rifapentine')) return 'PTN';
    return '';
  }
  function treatRange(code, w){
    if(!w) return null;
    if(code==='INH') return {min:10*w, max:15*w, cap:300};
    if(code==='RIF') return {min:10*w, max:20*w, cap:600};
    if(code==='PZA') return {min:30*w, max:40*w, cap:2000};
    if(code==='EMB') return {min:15*w, max:25*w, cap:1200};
    return null;
  }
  function splitStepFromRow(tr){
    const txt = (tr.querySelectorAll('td')[2]?.textContent||'').trim();
    if(/แคปซูล/.test(txt)) return 1;            // full capsule only
    if(/หักได้\/เก็บได้/.test(txt)) return 0.5; // halves allowed
    if(/เหลือต้องทิ้ง/.test(txt)) return 1;     // avoid halves
    return 1;
  }
  function strengthFromRow(tr){
    const tds=tr.querySelectorAll('td');
    let best=0;
    tds.forEach(td=>{
      const v=parseFloat((td.textContent||'').replace(/[^\d.]/g,''));
      if(!isNaN(v) && v>0 && v<=2000){
        if([50,100,150,300,400,450,500,600].includes(v)) best=v;
      }
    });
    return best||0;
  }
  function chooseSuggested(min,max,cap,strength,step){
    const hi = Math.min(max, cap||Infinity);
    const mid = (min + hi)/2;
    step = (!step||step<=0)?1:step;
    if(strength>0){
      const inc = strength*step;
      const kMin = Math.ceil(min/inc);
      const kMax = Math.floor(hi/inc);
      if(kMax>=kMin){
        let best=null, diff=1e9;
        for(let k=kMin;k<=kMax;k++){
          const mg=k*inc, d=Math.abs(mg-mid);
          if(d<diff){ diff=d; best=mg; }
        }
        if(best!==null) return Math.round(best);
      }
    }
    return Math.round(mid);
  }
  function chooseDissolveRate(tabsPerDay){
    const cand=[3,5,8,10]; let best=cand[0], score=1e9;
    for(const r of cand){
      const mix=Math.ceil(tabsPerDay)*r; // น้ำที่ผสม/วัน
      const ml=tabsPerDay*r;             // mL/วัน ที่กิน
      const near=Math.abs(Math.round(ml)-ml);
      const penalty=(mix>10)? (10+(mix-10)*5):0;
      const s=near + penalty + 0.01*mix;
      if(s<score){ score=s; best=r; }
    }
    return best;
  }

  // === Treatment autofill ===
  function autofillTreat(){
    const w = num($('#weight')?.value);
    $all('#treatTabTbl tbody tr').forEach(tr=>{
      const code=codeFromRow(tr);
      const r=treatRange(code,w);
      const mgIn=tr.querySelector('input.mg'); if(!mgIn || !r) return;
      const min=Math.round(r.min), max=Math.round(Math.min(r.max,r.cap));
      const s=strengthFromRow(tr), step=splitStepFromRow(tr);
      const sug=chooseSuggested(min,max,r.cap,s,step);
      mgIn.value=String(sug); fire(mgIn);
      const diss=tr.querySelector('input.diss') || tr.querySelector('input[placeholder*="mL"]');
      if(diss && s>0){ const tabs=sug/s; const rbest=chooseDissolveRate(tabs); diss.value=String(rbest); fire(diss); }
    });
  }

  // === TPT autofill (3HP/1HP fixed; others skip) ===
  function autofillTPT(){
    const rx = ($('#tptRx')?.value||'').toUpperCase();
    const w = num($('#weight')?.value);
    const age = num($('#age')?.value);
    $all('#tptTabTbl tbody tr').forEach(tr=>{
      const name=(tr.querySelector('td')?.textContent||'').toLowerCase();
      const mgIn=tr.querySelector('input.mg'); if(!mgIn) return;
      const s=strengthFromRow(tr);
      let sug=null;
      if(rx==='3HP'){
        if(name.includes('isoniazid')){ const perkg=(age>=12)? 15 : 25; sug=Math.min(Math.round(perkg*w), 900); }
        else if(name.includes('rifapentine')){ if(w<=14) sug=300; else if(w<=25) sug=450; else if(w<=32) sug=600; else if(w<=50) sug=750; else sug=900; }
      } else if(rx==='1HP'){
        if(name.includes('isoniazid')) sug=300;
        else if(name.includes('rifapentine')) sug=600;
      }
      if(sug!=null){ mgIn.value=String(sug); fire(mgIn); }
      const diss=tr.querySelector('input.diss') || tr.querySelector('input[placeholder*="mL"]');
      if(diss && s>0 && sug!=null){ const tabs=sug/s; const rbest=chooseDissolveRate(tabs); diss.value=String(rbest); fire(diss); }
    });
  }

  // === Add buttons next to inputs ===
  function addAutoButtons(){
    // Treatment: next to days input
    const days = document.getElementById('daysTreat') || document.querySelector('[name=daysTreat]');
    if(days && !document.getElementById('btnAutoTreat')){
      const b=document.createElement('button'); b.id='btnAutoTreat'; b.type='button'; b.textContent='ขนาดยาแนะนำ'; b.className='btn btn-mini';
      days.insertAdjacentElement('afterend', b);
      b.addEventListener('click', autofillTreat);
    }
    // TPT: next to dose total or regimen select
    let anchor = document.getElementById('tptDoseTotal') || document.getElementById('tptRx') || document.querySelector('select[name*=tpt]');
    if(anchor && !document.getElementById('btnAutoTPT')){
      const b=document.createElement('button'); b.id='btnAutoTPT'; b.type='button'; b.textContent='ขนาดยาแนะนำ'; b.className='btn btn-mini';
      anchor.insertAdjacentElement('afterend', b);
      b.addEventListener('click', autofillTPT);
    }
  }

  // Boot
  window.addEventListener('load', addAutoButtons);
  setTimeout(addAutoButtons, 600);
})();


// === v3: wire highlight for TPT regimen (3HP etc.) ===
(function(){
  function $ (s){ return document.querySelector(s); }
  function apply(){ const sel = $('#tptRx'); if(sel){ highlightRegimenRows(sel.value); } }
  if(document.readyState==='complete') apply();
  else window.addEventListener('load', apply);
  // delay retries in case UI builds later
  [200,600,1200].forEach(t=> setTimeout(apply, t));
  // change listener
  window.addEventListener('load', ()=>{ const sel=$('#tptRx'); if(sel){ sel.addEventListener('change', ()=> highlightRegimenRows(sel.value)); }});
})();


/* === v3b: Robust TPT suggest & highlight wiring === */
(function(){
  function num(v){ const n=parseFloat(v); return isNaN(n)?0:n; }
  const $$ = (s)=> Array.from(document.querySelectorAll(s));
  const $  = (s)=> document.querySelector(s);
  function text(n){ return (n?.textContent||'').trim(); }

  function findTptRegimenSelect(){
    const ids=['tptRx','tpt-regimen','regimen'];
    for(const id of ids){ const el = document.getElementById(id); if(el && el.tagName==='SELECT') return el; }
    // fallback: any select that contains option 3HP
    for(const s of $$('select')){
      if(text(s).match(/\b3HP\b/i)) return s;
    }
    return null;
  }

  function findTableByHeading(words){
    // find the first table after heading that includes any of words
    const hs = $$('h1,h2,h3,h4,h5,h6,strong');
    for(const h of hs){
      const t = text(h);
      if(words.some(w=> t.toLowerCase().includes(w))){
        let n = h.nextElementSibling;
        while(n && n.tagName!=='TABLE') n=n.nextElementSibling;
        if(n && n.tagName==='TABLE') return n;
      }
    }
    return null;
  }

  function getTptTables(){
    let tab = document.getElementById('tptTabTbl');
    let liq = document.getElementById('tptLiqTbl');
    if(!tab) tab = findTableByHeading(['tpt – เม็ด','tpt - เม็ด','tpt เม็ด','tpt (เม็ด)']);
    if(!liq) liq = findTableByHeading(['tpt – ยาน้ำ','tpt - ยาน้ำ','tpt ยาน้ำ','tpt (ยาน้ำ)']);
    // final fallbacks: first and second table within TPT section
    const section = $('#tptSection') || document.body;
    if(!tab){ tab = section.querySelectorAll('table')[0] || document.querySelectorAll('table')[0]; }
    if(!liq){ liq = section.querySelectorAll('table')[1] || document.querySelectorAll('table')[1]; }
    return {tab, liq};
  }

  function headerIndex(tbl, labelIncludes){
    if(!tbl) return -1;
    const row = tbl.querySelector('thead tr') || tbl.querySelector('tr');
    if(!row) return -1;
    const cells = Array.from(row.children);
    for(let i=0;i<cells.length;i++){
      if(text(cells[i]).toLowerCase().includes(labelIncludes)) return i;
    }
    return -1;
  }

  function setSuggestCell(tbl, rowIdx, colIdx, val, title=''){
    if(!tbl || colIdx<0) return;
    const rows = tbl.querySelectorAll('tbody tr');
    if(rowIdx<0 || rowIdx>=rows.length) return;
    const tds = rows[rowIdx].children;
    if(colIdx>=tds.length) return;
    tds[colIdx].textContent = (val==null? '' : String(val));
    if(title) tds[colIdx].title = title;
  }

  function highlightRegimenRows(rx){
    $$('.rx-hilite').forEach(el=> el.classList.remove('rx-hilite'));
    const map={H:'isoniazid', P:'rifapentine', R:'rifampicin'};
    const needs=new Set(); (String(rx).toUpperCase()).split('').forEach(ch=>{ if(map[ch]) needs.add(map[ch]); });
    const {tab, liq} = getTptTables();
    [tab,liq].forEach(tbl=>{
      if(!tbl) return;
      $$( 'tbody tr', tbl ).forEach(tr=>{
        const name = text(tr.children[0]).toLowerCase();
        for(const n of needs){ if(name.includes(n)){ tr.classList.add('rx-hilite'); break; } }
      });
    });
  }

  function updateTPTDoseSuggestions(){
    const sel = findTptRegimenSelect();
    const rx = (sel?.value||'').toUpperCase();
    const w = num($('#weight')?.value);
    const age = num($('#age')?.value);
    const {tab, liq} = getTptTables();
    if(!tab) return;

    const nameCol = headerIndex(tab, 'ยา');
    let suggCol = headerIndex(tab, 'คำแนะนำ');
    if(suggCol<0) suggCol = headerIndex(tab, 'suggest'); // เผื่อชื่อหัวคอลัมน์ต่างกัน
    const rows = tab.querySelectorAll('tbody tr');
    if(suggCol>=0){ rows.forEach((tr,i)=> setSuggestCell(tab,i,suggCol,'','')); }

    // highlight
    highlightRegimenRows(rx);

    if(rx==='3HP'){
      rows.forEach((tr,i)=>{
        const name = text(tr.children[nameCol>=0?nameCol:0]).toLowerCase();
        if(name.includes('isoniazid')){
          const perkg = (age>=12)? 15 : 25;
          const mg = Math.min(Math.round(perkg*w), 900);
          if(suggCol>=0) setSuggestCell(tab,i,suggCol, mg, `อายุ ${age} ปี → ${perkg} mg/kg × ${w} kg (≤900 mg)`);
        } else if(name.includes('rifapentine')){
          let mg=900;
          if(w<=14) mg=300; else if(w<=25) mg=450; else if(w<=32) mg=600; else if(w<=50) mg=750; else mg=900;
          if(suggCol>=0) setSuggestCell(tab,i,suggCol, mg, `น้ำหนัก ${w} kg → band`);
        }
      });
    } else if(rx==='1HP'){
      rows.forEach((tr,i)=>{
        const name = text(tr.children[nameCol>=0?nameCol:0]).toLowerCase();
        if(name.includes('isoniazid') && suggCol>=0) setSuggestCell(tab,i,suggCol, 300, 'Fixed 300 mg/day');
        if(name.includes('rifapentine') && suggCol>=0) setSuggestCell(tab,i,suggCol, 600, 'Fixed 600 mg/day');
      });
    }
  }

  // Wire events robustly
  function wireTPT(){
    const sel = findTptRegimenSelect();
    if(sel && !sel._wiredV3b){
      sel._wiredV3b = true;
      sel.addEventListener('change', updateTPTDoseSuggestions);
    }
    const w=$('#weight'), a=$('#age');
    if(w && !w._wiredV3b){ w._wiredV3b=true; w.addEventListener('input', updateTPTDoseSuggestions); }
    if(a && !a._wiredV3b){ a._wiredV3b=true; a.addEventListener('input', updateTPTDoseSuggestions); }

    // initial & delayed
    updateTPTDoseSuggestions();
    [200,600,1000,1600].forEach(t=> setTimeout(updateTPTDoseSuggestions, t));
  }

  if(document.readyState==='complete') wireTPT();
  else window.addEventListener('load', wireTPT);
  setTimeout(wireTPT, 500);
})();
