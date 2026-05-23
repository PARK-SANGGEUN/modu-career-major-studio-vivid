const $ = (id)=>document.getElementById(id);
const cats = ['전체', ...Object.keys(CATEGORY_META)];
let state = {q:'', cat:'전체', sort:'recommend', list:false, compare:[]};

function esc(v){return String(v||'').replace(/[&<>"]/g, s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[s]));}
function colorMeta(cat){return CATEGORY_META[cat] || ['#eef5ff','#2458d8','#2d65f6'];}
function init(){
  $('jobCount').textContent = JOBS.length;
  $('cat').innerHTML = cats.map(c=>`<option>${c}</option>`).join('');
  $('chips').innerHTML = cats.map(c=>`<button class="chip ${c==='전체'?'active':''}" data-cat="${c}">${c}</button>`).join('');
  $('q').addEventListener('input', e=>{state.q=e.target.value; render();});
  $('cat').addEventListener('change', e=>{state.cat=e.target.value; syncChips(); render();});
  $('sort').addEventListener('change', e=>{state.sort=e.target.value; render();});
  $('resetBtn').onclick=()=>{state.q='';state.cat='전체';state.sort='recommend';$('q').value='';$('cat').value='전체';$('sort').value='recommend';syncChips();render();};
  document.querySelectorAll('.chip').forEach(btn=>btn.onclick=()=>{state.cat=btn.dataset.cat;$('cat').value=state.cat;syncChips();render();});
  $('gridBtn').onclick=()=>{state.list=false;$('gridBtn').classList.add('on');$('listBtn').classList.remove('on');render();};
  $('listBtn').onclick=()=>{state.list=true;$('listBtn').classList.add('on');$('gridBtn').classList.remove('on');render();};
  $('closeModal').onclick=closeModal;$('modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal();});
  $('clearCompare').onclick=()=>{state.compare=[];renderCompare();};
  $('saveMemo').onclick=saveMemo;$('loadMemo').onclick=loadMemo;$('exportMemo').onclick=exportMemo;$('printBtn').onclick=printReport;
  $('toneBtn').onclick=()=>document.body.classList.toggle('warm');
  render();
}
function syncChips(){document.querySelectorAll('.chip').forEach(b=>b.classList.toggle('active', b.dataset.cat===state.cat));}
function filtered(){
  const q = state.q.trim().toLowerCase();
  let arr = JOBS.filter(j=> state.cat==='전체' || j.category===state.cat);
  if(q){arr = arr.filter(j=>[j.name,j.category,j.desc,...j.majors,...j.curriculum,...j.s2015,...j.s2022,...j.careers].join(' ').toLowerCase().includes(q));}
  if(state.sort==='name') arr.sort((a,b)=>a.name.localeCompare(b.name,'ko'));
  if(state.sort==='major') arr.sort((a,b)=>b.majors.length-a.majors.length);
  if(state.sort==='recommend') arr.sort((a,b)=>b.score-a.score);
  return arr;
}
function render(){
  const arr = filtered();
  $('resultCount').textContent = arr.length;
  const cards = $('cards'); cards.className = state.list ? 'cards list' : 'cards';
  cards.innerHTML = arr.slice(0,120).map(cardHTML).join('');
  cards.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openModal(b.dataset.open));
  cards.querySelectorAll('[data-add]').forEach(b=>b.onclick=(e)=>{e.stopPropagation();addCompare(b.dataset.add);});
}
function cardHTML(j){
  const [bg, tag, halo] = colorMeta(j.category);
  return `<article class="job-card" style="--tagBg:${bg};--tag:${tag};--halo:${halo}" onclick="openModal('${j.id}')">
    <div class="card-top"><span class="cat-badge">${esc(j.category)}</span><span class="tag">${esc(j.icon)}</span></div>
    <h3>${esc(j.name)}</h3>
    <div class="illustration">${jobSvg(j.icon, colorMeta(j.category)[1], colorMeta(j.category)[2])}</div>
    <p class="desc">${esc(j.desc)}</p>
    <div class="tags">${j.majors.slice(0,3).map(m=>`<span class="tag">${esc(m)}</span>`).join('')}</div>
    <div class="actions"><button data-open="${j.id}">상세 팝업</button><button class="dark" data-add="${j.id}">비교 담기</button></div>
  </article>`;
}
function findJob(id){return JOBS.find(j=>j.id===id);}
function addCompare(id){const j=findJob(id);if(!j)return;if(!state.compare.includes(id)){if(state.compare.length>=4)state.compare.shift();state.compare.push(id);}renderCompare();}
function renderCompare(){
  const box=$('compareBox');
  if(!state.compare.length){box.innerHTML='<p class="muted">아직 선택한 직업이 없습니다.</p>';return;}
  box.innerHTML = state.compare.map(id=>{const j=findJob(id);return `<div class="compare-item"><b>${esc(j.name)}</b><small>${esc(j.category)}</small><div>${j.majors.slice(0,2).map(m=>`<span class="tag">${esc(m)}</span>`).join('')}</div></div>`}).join('') + compareTable();
}
function compareTable(){
  const jobs=state.compare.map(findJob).filter(Boolean); if(jobs.length<2)return '';
  return `<table class="compare-table"><tr><th>직업</th>${jobs.map(j=>`<td>${esc(j.name)}</td>`).join('')}</tr><tr><th>학과</th>${jobs.map(j=>`<td>${j.majors.map(esc).join('<br>')}</td>`).join('')}</tr><tr><th>2022 과목</th>${jobs.map(j=>`<td>${j.s2022.map(esc).join('<br>')}</td>`).join('')}</tr></table>`;
}
function openModal(id){
  const j=findJob(id); if(!j)return;
  $('modalBody').innerHTML = `<div class="modal-body">
    <div class="modal-hero"><div class="illustration">${jobSvg(j.icon, colorMeta(j.category)[1], colorMeta(j.category)[2])}</div><div><span class="cat-badge">${esc(j.category)}</span><h2>${esc(j.name)}</h2><p class="lead">${esc(j.desc)}</p><div class="tags">${j.majors.map(m=>`<span class="tag">${esc(m)}</span>`).join('')}</div><button class="dark" onclick="addCompare('${j.id}')">비교에 담기</button></div></div>
    <div class="info-grid">
      ${box('대학 학과 커리큘럼', j.curriculum)}
      ${box('무엇을 배우나', ['핵심 개념 이해','실험·실습 또는 프로젝트','자료 해석과 문제 해결','전공 포트폴리오 제작'])}
      ${box('2015 개정 연계 과목', j.s2015)}
      ${box('2022 개정 연계 과목', j.s2022)}
      ${box('졸업 후 진로', j.careers)}
      ${box('상담 질문 예시', ['이 직업에서 가장 흥미로운 도구는 무엇인가요?','관련 과목 중 자신 있는 과목은 무엇인가요?','생기부에서 연결할 수 있는 탐구 경험은 무엇인가요?'])}
    </div>
  </div>`;
  $('modal').classList.add('show'); $('modal').setAttribute('aria-hidden','false');
}
function closeModal(){$('modal').classList.remove('show');$('modal').setAttribute('aria-hidden','true');}
function box(title, items){return `<div class="info-box"><h4>${esc(title)}</h4><ul>${items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`;}
function saveMemo(){localStorage.setItem('careerMemo', JSON.stringify({student:$('student').value,teacher:$('teacher').value,memo:$('memo').value,compare:state.compare}));alert('상담 메모를 저장했습니다.');}
function loadMemo(){const m=JSON.parse(localStorage.getItem('careerMemo')||'{}');$('student').value=m.student||'';$('teacher').value=m.teacher||'';$('memo').value=m.memo||'';state.compare=m.compare||[];renderCompare();}
function exportMemo(){const text=`학생명: ${$('student').value}\n상담교사: ${$('teacher').value}\n비교 직업: ${state.compare.map(id=>findJob(id)?.name).join(', ')}\n\n${$('memo').value}`;const blob=new Blob([text],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='진로상담메모.txt';a.click();URL.revokeObjectURL(a.href);}
function printReport(){
  const jobs=state.compare.map(findJob).filter(Boolean).slice(0,4); const fallback=filtered().slice(0,2); const target=jobs.length?jobs:fallback;
  $('printReport').innerHTML = `<div class="report-page"><div class="report-title"><div><h1>학생 진로·학과 상담 리포트</h1><p>Copyright@All Teachers</p></div><div><b>학생</b> ${esc($('student').value||'미입력')}<br><b>상담교사</b> ${esc($('teacher').value||'미입력')}</div></div><div class="report-grid">${target.map(j=>`<div class="report-box"><h3>${esc(j.name)}</h3><p>${esc(j.desc)}</p><h4>관련 학과</h4><ul>${j.majors.map(m=>`<li>${esc(m)}</li>`).join('')}</ul><h4>대학 커리큘럼</h4><ul>${j.curriculum.map(m=>`<li>${esc(m)}</li>`).join('')}</ul><h4>2015 과목</h4><p>${j.s2015.map(esc).join(', ')}</p><h4>2022 과목</h4><p>${j.s2022.map(esc).join(', ')}</p></div>`).join('')}</div><div class="report-box" style="margin-top:14px"><h3>상담 메모</h3><p>${esc($('memo').value||'')}</p></div></div>`;
  window.print();
}
function jobSvg(type, c1, c2){
  const common=`<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect x="8" y="8" width="300" height="132" rx="28" fill="#f8fdff"/><circle class="person-move" cx="86" cy="66" r="22" fill="url(#g)"/><path d="M63 124c8-32 39-32 47 0" fill="none" stroke="${c1}" stroke-width="8" stroke-linecap="round"/>`;
  const map={
    doctor:`${common}<rect x="120" y="58" width="70" height="58" rx="10" fill="#fff" stroke="${c1}" stroke-width="7"/><path class="tool-move" d="M205 70h45m-22-22v45" stroke="${c2}" stroke-width="8" stroke-linecap="round"/><path d="M72 82c-30 22-31 49-31 49" stroke="${c1}" stroke-width="7" fill="none"/><circle cx="42" cy="132" r="8" fill="${c1}"/>`,
    nurse:`${common}<path d="M61 42h50v18H61z" fill="#fff" stroke="${c1}" stroke-width="6"/><path d="M86 45v12M80 51h12" stroke="${c2}" stroke-width="5"/><path class="tool-move" d="M165 60c32 0 32 45 0 45s-32-45 0-45" fill="none" stroke="${c1}" stroke-width="6"/><path d="M210 102h42" stroke="${c2}" stroke-width="7"/>`,
    pharma:`${common}<rect class="tool-move" x="130" y="62" width="70" height="26" rx="13" fill="none" stroke="${c1}" stroke-width="7"/><path d="M165 62v26M220 56l34 34" stroke="${c2}" stroke-width="7"/><rect x="220" y="56" width="46" height="46" rx="13" fill="none" stroke="${c2}" stroke-width="6"/>`,
    therapy:`${common}<path class="tool-move" d="M139 104c25-35 64-35 91 0" fill="none" stroke="${c1}" stroke-width="8"/><circle cx="135" cy="105" r="12" fill="${c2}"/><circle cx="236" cy="105" r="12" fill="${c2}"/><path d="M169 61l50 24" stroke="${c1}" stroke-width="7"/>`,
    lab:`${common}<path class="tool-move" d="M150 48v70h58V48" fill="none" stroke="${c1}" stroke-width="7"/><path d="M150 88h58" stroke="${c2}" stroke-width="7"/><circle cx="230" cy="70" r="26" fill="none" stroke="${c2}" stroke-width="7"/><path d="M248 90l30 30" stroke="${c2}" stroke-width="7"/>`,
    radiology:`${common}<rect x="130" y="55" width="96" height="65" rx="12" fill="none" stroke="${c1}" stroke-width="7"/><path class="tool-move" d="M157 72v33m21-33v33m21-33v33" stroke="${c2}" stroke-width="5"/><circle cx="250" cy="88" r="22" fill="none" stroke="${c1}" stroke-width="7"/>`,
    counsel:`${common}<path d="M132 70h110a18 18 0 0 1 0 36h-66l-28 20v-20h-16a18 18 0 0 1 0-36z" fill="#fff" stroke="${c1}" stroke-width="7"/><path class="tool-move" d="M160 88h72" stroke="${c2}" stroke-width="6"/>`,
    teacher:`${common}<rect x="125" y="50" width="125" height="75" rx="8" fill="#fff" stroke="${c1}" stroke-width="7"/><path class="tool-move" d="M145 72h80M145 93h55" stroke="${c2}" stroke-width="6"/><path d="M111 83l34-20" stroke="${c1}" stroke-width="7"/>`,
    ai:`${common}<rect x="128" y="52" width="100" height="74" rx="16" fill="none" stroke="${c1}" stroke-width="7"/><path class="tool-move" d="M153 88h50M178 63v50" stroke="${c2}" stroke-width="6"/><circle cx="250" cy="66" r="8" fill="${c2}"/><circle cx="250" cy="111" r="8" fill="${c2}"/>`,
    data:`${common}<path d="M132 118V70M170 118V54M208 118V84M246 118V45" stroke="${c1}" stroke-width="14" stroke-linecap="round"/><path class="tool-move" d="M128 64l42-20 38 36 40-45" fill="none" stroke="${c2}" stroke-width="6"/>`,
    security:`${common}<path class="tool-move" d="M184 42l55 22v38c0 24-19 39-55 53-36-14-55-29-55-53V64z" fill="none" stroke="${c1}" stroke-width="7"/><path d="M160 91l18 18 39-45" stroke="${c2}" stroke-width="8" fill="none"/>`,
    developer:`${common}<rect x="126" y="60" width="125" height="72" rx="10" fill="none" stroke="${c1}" stroke-width="7"/><path class="tool-move" d="M164 82l-18 16 18 16M213 82l18 16-18 16M191 80l-14 36" stroke="${c2}" stroke-width="6" fill="none"/>`,
    game:`${common}<path class="tool-move" d="M130 82c16-28 92-28 108 0l14 40c5 14-15 23-27 7l-9-12h-80l-9 12c-12 16-32 7-27-7z" fill="none" stroke="${c1}" stroke-width="7"/><circle cx="152" cy="96" r="6" fill="${c2}"/><path d="M208 94h28M222 80v28" stroke="${c2}" stroke-width="6"/>`,
    camera:`${common}<rect x="128" y="62" width="90" height="58" rx="12" fill="none" stroke="${c1}" stroke-width="7"/><circle cx="173" cy="91" r="18" fill="none" stroke="${c2}" stroke-width="6"/><path class="tool-move" d="M218 80l48-24v70l-48-24z" fill="none" stroke="${c1}" stroke-width="7"/>`,
    journal:`${common}<path d="M132 54h92v72h-92z" fill="#fff" stroke="${c1}" stroke-width="7"/><path class="tool-move" d="M150 75h56M150 93h56M150 111h34" stroke="${c2}" stroke-width="5"/><path d="M236 78l35 30" stroke="${c1}" stroke-width="8"/>`,
    design:`${common}<rect x="130" y="48" width="92" height="78" rx="16" fill="none" stroke="${c1}" stroke-width="7"/><path class="tool-move" d="M245 48l-42 84" stroke="${c2}" stroke-width="8"/><circle cx="249" cy="45" r="10" fill="${c2}"/>`,
    product:`${common}<path class="tool-move" d="M178 48l60 35v55l-60 35-60-35V83z" fill="none" stroke="${c1}" stroke-width="7"/><path d="M118 83l60 35 60-35M178 118v55" stroke="${c2}" stroke-width="6"/>`,
    art:`${common}<path class="tool-move" d="M130 115c12-52 83-80 116-44 17 19-6 43-29 34-11-4-18 2-18 14z" fill="none" stroke="${c1}" stroke-width="7"/><circle cx="158" cy="89" r="7" fill="${c2}"/><circle cx="184" cy="73" r="7" fill="${c2}"/><circle cx="216" cy="77" r="7" fill="${c2}"/>`,
    architect:`${common}<path class="tool-move" d="M130 118V72h58v46M188 84l50 24v10" fill="none" stroke="${c1}" stroke-width="7"/><path d="M126 132c36 10 72-12 112 0" stroke="#cbd5e1" stroke-width="6"/><path d="M150 50h64M245 55h28" stroke="${c2}" stroke-width="6"/>`,
    urban:`${common}<path d="M128 54h114v78H128z" fill="#fff" stroke="${c1}" stroke-width="7"/><path class="tool-move" d="M142 82h86M160 54v78M204 54v78M142 108l86-48" stroke="${c2}" stroke-width="5"/><circle cx="204" cy="84" r="10" fill="${c1}"/>`,
    civil:`${common}<path class="tool-move" d="M125 121c24-52 103-52 128 0M144 90h90M152 91v34M181 91v34M212 91v34" fill="none" stroke="${c1}" stroke-width="7"/><path d="M117 130h150" stroke="#cbd5e1" stroke-width="6"/>`,
    traffic:`${common}<rect x="142" y="45" width="44" height="100" rx="18" fill="none" stroke="${c1}" stroke-width="7"/><circle cx="164" cy="70" r="9" fill="#ff4f4f"/><circle cx="164" cy="96" r="9" fill="#ffd43b"/><circle cx="164" cy="122" r="9" fill="#22c55e"/><path class="tool-move" d="M210 126c30-45 60-45 78 0" stroke="${c2}" stroke-width="7" fill="none"/>`,
    car:`${common}<path class="tool-move" d="M125 100l22-33h73l24 33h15v26H111v-26z" fill="none" stroke="${c1}" stroke-width="7"/><circle cx="143" cy="128" r="12" fill="${c2}"/><circle cx="227" cy="128" r="12" fill="${c2}"/>`,
    robot:`${common}<rect class="tool-move" x="133" y="58" width="88" height="70" rx="16" fill="none" stroke="${c1}" stroke-width="7"/><circle cx="160" cy="90" r="8" fill="${c2}"/><circle cx="195" cy="90" r="8" fill="${c2}"/><path d="M177 58V39M153 127v22M201 127v22M222 82h35" stroke="${c1}" stroke-width="7"/>`,
    chip:`${common}<rect class="tool-move" x="136" y="55" width="92" height="92" rx="15" fill="none" stroke="${c1}" stroke-width="7"/><path d="M158 78h48v48h-48zM120 75h16M120 100h16M120 125h16M228 75h16M228 100h16M228 125h16" stroke="${c2}" stroke-width="5" fill="none"/>`,
    circuit:`${common}<path class="tool-move" d="M135 76h70v-22h46M135 110h54v24h64M174 76v34" stroke="${c1}" stroke-width="7" fill="none"/><circle cx="253" cy="54" r="10" fill="${c2}"/><circle cx="253" cy="134" r="10" fill="${c2}"/>`,
    chem:`${common}<path class="tool-move" d="M165 48v36l-35 58h95l-35-58V48" fill="none" stroke="${c1}" stroke-width="7"/><path d="M146 118h62" stroke="${c2}" stroke-width="7"/><circle cx="232" cy="69" r="9" fill="${c2}"/><circle cx="253" cy="48" r="6" fill="${c2}"/>`,
    machine:`${common}<circle class="tool-move" cx="178" cy="93" r="42" fill="none" stroke="${c1}" stroke-width="9"/><circle cx="178" cy="93" r="13" fill="${c2}"/><path d="M178 37v25M178 124v25M122 93h25M209 93h25" stroke="${c1}" stroke-width="7"/>`,
    rocket:`${common}<path class="tool-move" d="M180 39c32 35 34 70 0 107-34-37-32-72 0-107z" fill="none" stroke="${c1}" stroke-width="7"/><circle cx="180" cy="76" r="12" fill="${c2}"/><path d="M160 119l-24 22M200 119l24 22" stroke="${c2}" stroke-width="7"/>`,
    bio:`${common}<path class="tool-move" d="M145 48c64 20 20 76 84 96M229 48c-64 20-20 76-84 96" fill="none" stroke="${c1}" stroke-width="7"/><path d="M158 70h58M150 96h72M158 122h58" stroke="${c2}" stroke-width="5"/>`,
    eco:`${common}<path class="tool-move" d="M160 126c-6-58 38-80 85-76-2 57-43 83-85 76z" fill="none" stroke="${c1}" stroke-width="7"/><path d="M166 119c22-28 43-42 74-62" stroke="${c2}" stroke-width="6"/><path d="M132 126h134" stroke="#cbd5e1" stroke-width="6"/>`,
    climate:`${common}<path class="tool-move" d="M137 94c-4-27 35-38 47-17 17-25 58-7 50 23 28 0 29 37-2 37h-88c-35 0-38-39-7-43z" fill="none" stroke="${c1}" stroke-width="7"/><path d="M148 51h34M225 55h34" stroke="${c2}" stroke-width="6"/>`,
    vet:`${common}<path class="tool-move" d="M145 118c0-34 68-34 68 0M153 80l-21-18M205 80l21-18" fill="none" stroke="${c1}" stroke-width="7"/><circle cx="163" cy="95" r="6" fill="${c2}"/><circle cx="195" cy="95" r="6" fill="${c2}"/><path d="M176 108h8" stroke="${c2}" stroke-width="6"/>`,
    food:`${common}<path class="tool-move" d="M140 56v72M165 56v72M128 86h50M212 54c31 24 31 56 0 78" fill="none" stroke="${c1}" stroke-width="7"/><circle cx="246" cy="92" r="27" fill="none" stroke="${c2}" stroke-width="7"/>`,
    farm:`${common}<path class="tool-move" d="M137 132c5-42 32-65 70-70 7 42-20 66-70 70z" fill="none" stroke="${c1}" stroke-width="7"/><rect x="220" y="64" width="50" height="46" rx="10" fill="none" stroke="${c2}" stroke-width="7"/><path d="M244 64v-20M232 87h25" stroke="${c2}" stroke-width="5"/>`,
    business:`${common}<path d="M132 118V64h96v54" fill="none" stroke="${c1}" stroke-width="7"/><path class="tool-move" d="M150 102l26-24 21 17 38-43" fill="none" stroke="${c2}" stroke-width="7"/><path d="M124 130h120" stroke="#cbd5e1" stroke-width="6"/>`,
    marketing:`${common}<path class="tool-move" d="M132 88l92-35v82l-92-35z" fill="none" stroke="${c1}" stroke-width="7"/><path d="M224 78h34M224 110h34" stroke="${c2}" stroke-width="6"/><path d="M133 101l18 41" stroke="${c1}" stroke-width="7"/>`,
    account:`${common}<rect x="130" y="54" width="82" height="92" rx="12" fill="none" stroke="${c1}" stroke-width="7"/><path class="tool-move" d="M147 78h48M147 102h48M147 126h26M230 72h34M230 96h34M230 120h34" stroke="${c2}" stroke-width="5"/>`,
    law:`${common}<path class="tool-move" d="M180 45v91M135 72h90M150 72l-26 48h52zM211 72l-26 48h52z" fill="none" stroke="${c1}" stroke-width="7"/><path d="M148 141h64" stroke="${c2}" stroke-width="7"/>`,
    police:`${common}<path class="tool-move" d="M180 45l50 24v34c0 24-18 39-50 52-32-13-50-28-50-52V69z" fill="none" stroke="${c1}" stroke-width="7"/><path d="M157 97h46M180 74v46" stroke="${c2}" stroke-width="6"/>`,
    fire:`${common}<path class="tool-move" d="M178 141c-38-26-8-57-4-82 26 26 61 54 4 82z" fill="none" stroke="${c1}" stroke-width="7"/><path d="M216 105h50M244 105v34" stroke="${c2}" stroke-width="7"/>`,
    sport:`${common}<path class="tool-move" d="M148 68l34 34 40-45M183 102l-33 42M183 102l47 31" fill="none" stroke="${c1}" stroke-width="8"/><circle cx="148" cy="54" r="15" fill="${c2}"/><path d="M235 60h42" stroke="${c2}" stroke-width="7"/>`,
    tour:`${common}<path class="tool-move" d="M135 57h98v76h-98z" fill="none" stroke="${c1}" stroke-width="7"/><path d="M160 57v76M206 57v76M135 94h98" stroke="${c2}" stroke-width="5"/><path d="M248 83l26-22v55z" fill="none" stroke="${c1}" stroke-width="7"/>`
  };
  return `<svg viewBox="0 0 316 154" xmlns="http://www.w3.org/2000/svg" role="img">${map[type] || map.developer}</svg>`;
}
init();
