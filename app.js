/* ══════════════════════════════════════
   FSD DASHBOARD — app.js
   ══════════════════════════════════════ */

// ─────────────────────────────────────
// CONFIG
// ─────────────────────────────────────
const DRIVE_FOLDER_ID = '1gKiaoYjIh1tJJCQavCz4209sRp3XEnII';
const DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${DRIVE_FOLDER_ID}`;
// Set your Google Apps Script Web App URL here for real uploads:
const GAS_URL = '';

// ─────────────────────────────────────
// STATUS MAP
// ─────────────────────────────────────
const SM = {
  head: { label:'Head FSD',  cls:'s-head', icon:'fa-user-tie',     color:'#2E7D32' },
  pel:  { label:'Pel',       cls:'s-pel',  icon:'fa-user-tag',     color:'#1565C0' },
  ops:  { label:'Ops',       cls:'s-ops',  icon:'fa-cogs',         color:'#E65100' },
  air:  { label:'Air',       cls:'s-air',  icon:'fa-plane',        color:'#4A148C' },
  dg:   { label:'DG',        cls:'s-dg',   icon:'fa-stamp',        color:'#311B92' },
  done: { label:'Completed', cls:'s-done', icon:'fa-check-circle', color:'#00695C' },
};
const ST_ALL = ['head','pel','ops','air','dg','done'];

// ─────────────────────────────────────
// GLOBAL STATE
// ─────────────────────────────────────
let CU = null;          // current user
let eDid = null;        // editing doc id
let eUid = null;        // editing user id
let eSid = null;        // editing status id
let selFiles = [];      // selected upload files
let sheetPages = [];    // google sheet viewer pages
let shNid = 1;          // sheet id counter
let activeTrackTab = 'all';

// Dashboard stat cards (customizable)
let dashStats = [
  {id:'total', label:'Total Documents', icon:'fa-file-alt',     color:'b', filter:null},
  {id:'pel',   label:'Pel',             icon:'fa-user-tag',     color:'c', filter:'pel'},
  {id:'ops',   label:'Ops',             icon:'fa-cogs',         color:'o', filter:'ops'},
  {id:'air',   label:'Air',             icon:'fa-plane',        color:'p', filter:'air'},
  {id:'done',  label:'Completed',       icon:'fa-check-circle', color:'g', filter:'done'},
  {id:'users', label:'Total Users',     icon:'fa-users',        color:'y', filter:'users'},
];

// Admin menu items (customizable)
let adminMenuItems = [
  {id:'dash',  label:'Dashboard',          icon:'fa-tachometer-alt', visible:true},
  {id:'docs',  label:'All Documents',       icon:'fa-file-alt',       visible:true},
  {id:'track', label:'Document Tracking',   icon:'fa-route',          visible:true},
  {id:'stats', label:'Statistics FSD',      icon:'fa-th',             visible:true},
  {id:'users', label:'User Management',     icon:'fa-users-cog',      visible:true},
  {id:'customize', label:'Customize',       icon:'fa-sliders-h',      visible:true},
];
let staffMenuItems = [
  {id:'sdash',   label:'Dashboard',        icon:'fa-home',           visible:true},
  {id:'mydocs',  label:'My Documents',     icon:'fa-folder-open',    visible:true},
  {id:'mytrack', label:'Track My Docs',    icon:'fa-search-location',visible:true},
  {id:'stats',   label:'Statistics FSD',   icon:'fa-th',             visible:true, readOnly:true},
  {id:'profile', label:'Edit Profile',     icon:'fa-user-edit',      visible:true},
];
// Extra custom pages added by user
let customPages = [];

// ─────────────────────────────────────
// DATABASE (local demo)
// ─────────────────────────────────────
const DB = {
  users: [
    {id:1, u:'admin', p:'1234', name:'John Admin',   dept:'IT Department',   role:'admin'},
    {id:2, u:'staff', p:'1234', name:'Jane Staff',   dept:'Finance Division',role:'staff'},
    {id:3, u:'staff2',p:'1234', name:'Michael Ops',  dept:'Strategy Division',role:'staff'},
  ],
  docs: [
    {id:1,dcalNo:'DCAL-001',dcalDate:'2025-01-10',fsdNo:'FSD-2568-001',fsdDate:'2025-01-12',docNo:'DOC/001',docDate:'2025-01-08',subject:'IT System Development Budget Approval',status:'done',statusNote:'Approved',files:[{name:'IT_Budget.pdf',type:'pdf',url:'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF2.pdf'}],uid:1,fiscal:'2568'},
    {id:2,dcalNo:'DCAL-002',dcalDate:'2025-01-15',fsdNo:'FSD-2568-002',fsdDate:'2025-01-17',docNo:'DOC/002',docDate:'2025-01-14',subject:'Management Committee Meeting Report No. 1/2568',status:'pel',statusNote:'',files:[{name:'Meeting.pdf',type:'pdf',url:'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF2.pdf'}],uid:2,fiscal:'2568'},
    {id:3,dcalNo:'DCAL-003',dcalDate:'2025-02-05',fsdNo:'FSD-2568-003',fsdDate:'2025-02-07',docNo:'DOC/003',docDate:'2025-02-03',subject:'MOU Academic Cooperation Agreement',status:'dg',statusNote:'Waiting for DG signature',files:[{name:'MOU.pdf',type:'pdf',url:'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF2.pdf'}],uid:3,fiscal:'2568'},
    {id:4,dcalNo:'DCAL-004',dcalDate:'2025-02-20',fsdNo:'FSD-2568-004',fsdDate:'2025-02-22',docNo:'DOC/004',docDate:'2025-02-18',subject:'Digital Taskforce Appointment Order',status:'head',statusNote:'Pending review',files:[{name:'Order.pdf',type:'pdf',url:'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF2.pdf'}],uid:1,fiscal:'2568'},
    {id:5,dcalNo:'DCAL-005',dcalDate:'2025-03-10',fsdNo:'FSD-2568-005',fsdDate:'2025-03-12',docNo:'DOC/005',docDate:'2025-03-08',subject:'Strategic Development Plan 2568-2572',status:'ops',statusNote:'',files:[{name:'Plan.pdf',type:'pdf',url:'https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF2.pdf'}],uid:2,fiscal:'2568'},
  ],
  nid: {u:4, d:6},
};

// ─────────────────────────────────────
// SPREADSHEET STATE
// ─────────────────────────────────────
const COLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
let ssPages = [{id:1, name:'Sheet 1', data:initSSData(30,12), cellStyles:{}, links:{}}];
let ssNid = 2, activeSSPage = 1;
let activeCell = null; // {r,c}
let selRange = null;   // {r1,c1,r2,c2}

function initSSData(rows, cols) {
  const d = [];
  for (let r = 0; r < rows; r++) d.push(Array(cols).fill(''));
  return d;
}

// ─────────────────────────────────────
// AUTH
// ─────────────────────────────────────
function doLogin() {
  const u = document.getElementById('lu').value.trim();
  const p = document.getElementById('lp').value.trim();
  const usr = DB.users.find(x => x.u === u && x.p === p);
  if (!usr) {
    Swal.fire({icon:'error',title:'Login Failed',text:'Invalid username or password',confirmButtonColor:'var(--p)'});
    return;
  }
  CU = usr; showApp();
}
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('lp').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
});

function doLogout() {
  Swal.fire({title:'Sign Out?',icon:'question',showCancelButton:true,confirmButtonText:'Sign Out',
    cancelButtonText:'Cancel',confirmButtonColor:'var(--rd)'})
  .then(r => {
    if (r.isConfirmed) {
      CU = null;
      document.getElementById('LP').style.display = 'flex';
      document.getElementById('AP').style.display = 'none';
    }
  });
}

// ─────────────────────────────────────
// APP INIT
// ─────────────────────────────────────
function showApp() {
  document.getElementById('LP').style.display = 'none';
  document.getElementById('AP').style.display = 'block';
  const ini = initials(CU.name);
  ['sbAva','tAva'].forEach(id => document.getElementById(id).textContent = ini);
  document.getElementById('sbName').textContent = CU.name;
  document.getElementById('sbRole').textContent = CU.role === 'admin' ? 'Admin' : 'Staff';
  document.getElementById('tDate').textContent = new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
  buildNav();
  goPage(CU.role === 'admin' ? 'dash' : 'sdash');
}
function initials(n) {
  const a = (n || '').split(' ');
  return ((a[0]?.[0] || '') + (a[1]?.[0] || '')).toUpperCase() || '?';
}

// ─────────────────────────────────────
// NAVIGATION
// ─────────────────────────────────────
const TITLES = {
  dash:'Dashboard', docs:'All Documents', track:'Document Tracking',
  stats:'Statistics FSD', users:'User Management', customize:'Customize',
  sdash:'Dashboard', mydocs:'My Documents', mytrack:'Track My Docs', profile:'Edit Profile',
};

function buildNav() {
  const n = document.getElementById('sbNav');
  let html = '';
  const items = CU.role === 'admin' ? adminMenuItems : staffMenuItems;
  const visItems = items.filter(m => m.visible);

  html += `<div class="ns">Menu</div>`;
  visItems.forEach(m => {
    html += `<button class="ni" id="ni-${m.id}" onclick="goPage('${m.id}')"><span class="nic"><i class="fas ${m.icon}"></i></span>${m.label}</button>`;
  });

  // Google Sheet viewer pages
  if (sheetPages.length > 0) {
    html += `<div class="ns">Google Sheets</div>`;
    sheetPages.forEach(s => {
      html += `<button class="ni" id="sni-${s.id}" onclick="goSheetPage(${s.id})"><span class="nic"><i class="fas fa-table" style="color:#FBC02D"></i></span>
        <span style="flex:1;overflow:hidden;text-overflow:ellipsis;max-width:130px">${s.name}</span>
        <button onclick="event.stopPropagation();rmSheet(${s.id})" style="background:none;border:none;color:rgba(255,255,255,.35);cursor:pointer;font-size:11px;padding:2px 5px"><i class="fas fa-times"></i></button>
      </button>`;
    });
  }

  // Custom pages
  if (customPages.length > 0) {
    html += `<div class="ns">Custom Pages</div>`;
    customPages.forEach(cp => {
      html += `<button class="ni" id="ni-cp-${cp.id}" onclick="goCustomPage('${cp.id}')"><span class="nic"><i class="fas ${cp.icon || 'fa-file'}"></i></span>${cp.label}</button>`;
    });
  }

  n.innerHTML = html;
}

function goPage(p) {
  deactivateAll();
  const ni = document.getElementById('ni-' + p);
  if (ni) ni.classList.add('active');
  document.getElementById('tTitle').textContent = TITLES[p] || p;
  if (p === 'stats') { goStatsPage(); return; }
  let el = document.getElementById('pg-' + p);
  if (!el) { el = document.createElement('div'); el.className = 'pg'; el.id = 'pg-' + p; document.getElementById('contentArea').appendChild(el); }
  el.classList.add('active');
  renderPage(p, el);
  if (window.innerWidth <= 768) closeMobSb();
}

function goSheetPage(id) {
  deactivateAll();
  const ni = document.getElementById('sni-' + id);
  if (ni) ni.classList.add('active');
  const s = sheetPages.find(x => x.id === id);
  if (!s) return;
  document.getElementById('tTitle').textContent = '📊 ' + s.name;
  let el = document.getElementById('shpg-' + id);
  if (!el) { el = document.createElement('div'); el.className = 'pg'; el.id = 'shpg-' + id; document.getElementById('contentArea').appendChild(el); }
  el.classList.add('active');
  renderSheetPage(s, el);
  if (window.innerWidth <= 768) closeMobSb();
}

function goCustomPage(id) {
  deactivateAll();
  const ni = document.getElementById('ni-cp-' + id);
  if (ni) ni.classList.add('active');
  const cp = customPages.find(x => x.id === id);
  if (!cp) return;
  document.getElementById('tTitle').textContent = cp.label;
  let el = document.getElementById('cp-' + id);
  if (!el) { el = document.createElement('div'); el.className = 'pg'; el.id = 'cp-' + id; document.getElementById('contentArea').appendChild(el); }
  el.classList.add('active');
  el.innerHTML = `<div class="card"><div class="ch"><h3><i class="fas ${cp.icon||'fa-file'}" style="color:var(--p)"></i> ${cp.label}</h3><button class="btn btn-d btn-sm" onclick="deleteCustomPage('${cp.id}')"><i class="fas fa-trash"></i> Remove Page</button></div>
    <div class="cb">
      <p style="font-size:13px;color:var(--g500);margin-bottom:16px">Custom page: <strong>${cp.label}</strong> — Add your content below.</p>
      <div contenteditable="true" style="min-height:200px;border:1.5px dashed var(--g300);border-radius:var(--r);padding:16px;font-size:13px;outline:none;color:var(--g900)" onblur="saveCustomPageContent('${cp.id}',this.innerHTML)">${cp.content||'<p>Click here to start typing...</p>'}</div>
    </div></div>`;
  if (window.innerWidth <= 768) closeMobSb();
}

function deactivateAll() {
  document.querySelectorAll('.ni').forEach(i => i.classList.remove('active'));
  document.querySelectorAll('.pg').forEach(x => { x.classList.remove('active'); x.innerHTML = ''; });
  document.querySelectorAll('[id^="shpg-"]').forEach(x => { x.classList.remove('active'); x.innerHTML = ''; });
  document.querySelectorAll('[id^="cp-"]').forEach(x => { x.classList.remove('active'); x.innerHTML = ''; });
}

function renderPage(p, el) {
  const R = {
    dash: renderDash, docs: renderDocs,
    track: (e) => renderTrack(e, 'all', false),
    users: renderUsers, customize: renderCustomize,
    sdash: renderSDash, mydocs: renderMyDocs,
    mytrack: (e) => renderTrack(e, 'all', true),
    profile: renderProfile,
  };
  if (R[p]) R[p](el);
}

// ─────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────
function renderDash(el) {
  const bySt = {}; ST_ALL.forEach(k => { bySt[k] = 0; });
  DB.docs.forEach(d => { bySt[d.status] = (bySt[d.status] || 0) + 1; });
  const fyMap = {}; DB.docs.forEach(d => { fyMap[d.fiscal] = (fyMap[d.fiscal] || 0) + 1; });

  const colorMap = {b:'b',p:'p',o:'o',c:'c',g:'g',r:'r',y:'y',t:'t'};
  const cardsHtml = dashStats.map(s => {
    let v = s.filter === null ? DB.docs.length : s.filter === 'users' ? DB.users.length : (bySt[s.filter] || 0);
    const ft = s.filter === null ? 'all' : s.filter;
    return `<div class="sc" onclick="showQuickFilter('${ft}','${s.label}')">
      <div class="sci ${colorMap[s.color]||'b'}"><i class="fas ${s.icon}"></i></div>
      <div><div class="sc-v">${v}</div><div class="sc-l">${s.label}</div></div>
    </div>`;
  }).join('');

  el.innerHTML = `
  <div class="sg">${cardsHtml}</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:22px" id="dGrid">
    <div class="card"><div class="ch"><h3><i class="fas fa-chart-pie" style="color:var(--pu)"></i> Status Distribution</h3></div>
    <div class="cb"><div class="cw"><canvas id="dnut"></canvas></div></div></div>
    <div class="card"><div class="ch"><h3><i class="fas fa-calendar-alt" style="color:var(--p)"></i> Year</h3></div>
    <div class="cb"><div class="cw"><canvas id="fyBar"></canvas></div></div></div>
  </div>
  <div class="card"><div class="ch"><h3><i class="fas fa-clock" style="color:var(--og)"></i> Recent Documents</h3></div>
  <div class="cb"><div class="tw"><table>
    <thead><tr><th>FSD No</th><th>Subject</th><th>Status</th><th>Date</th><th>Files</th></tr></thead>
    <tbody>${[...DB.docs].reverse().slice(0,5).map(d => `<tr>
      <td><code style="font-size:11px">${d.fsdNo}</code></td>
      <td class="tdl" onclick="openDet(${d.id})" style="max-width:220px">${d.subject}</td>
      <td>${sbadge(d.status)}</td><td style="white-space:nowrap">${d.fsdDate}</td>
      <td><div style="display:flex;gap:3px">${d.files.map(f => `<span onclick="viewFile('${f.name}','${encodeURIComponent(f.url||'')}','${f.type||''}')" style="cursor:pointer">${ficon(f.type)}</span>`).join('')}</div></td>
    </tr>`).join('')}</tbody>
  </table></div></div></div>`;

  const stClr = {head:'#2E7D32',pel:'#1565C0',ops:'#F57C00',air:'#7B1FA2',dg:'#311B92',done:'#00695C'};
  const pal = ['#1565C0','#4A2C6D','#F57C00','#2E7D32','#D32F2F','#0288D1'];
  setTimeout(() => {
    const dc = document.getElementById('dnut');
    if (dc) new Chart(dc, {type:'doughnut',data:{labels:ST_ALL.map(k=>SM[k].label),datasets:[{data:ST_ALL.map(k=>bySt[k]),backgroundColor:ST_ALL.map(k=>stClr[k]),borderWidth:2}]},
      options:{responsive:true,maintainAspectRatio:false,onClick:(e,els)=>{if(els.length){const k=ST_ALL[els[0].index];showQuickFilter(k,SM[k].label);}},
        plugins:{legend:{position:'bottom',labels:{font:{family:'Kanit',size:10},padding:8}}}}});
    const fc = document.getElementById('fyBar');
    if (fc) {
      const fyLabels = Object.keys(fyMap).map(be => `${be} (CE ${parseInt(be)-543})`);
      new Chart(fc, {type:'bar',data:{labels:fyLabels,datasets:[{label:'Docs',data:Object.values(fyMap),
        backgroundColor:fyLabels.map((_,i)=>pal[i%pal.length]+'CC'),borderColor:fyLabels.map((_,i)=>pal[i%pal.length]),borderWidth:2,borderRadius:6}]},
        options:{responsive:true,maintainAspectRatio:false,
          onClick:(e,els)=>{if(els.length){const be=Object.keys(fyMap)[els[0].index];showQuickFilter('fy_'+be,`Year ${be}`);}},
          plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{stepSize:1,font:{family:'Kanit'}}},x:{ticks:{font:{family:'Kanit',size:10}}}}}});
    }
    fixDashGrid();
  }, 80);
}

function showQuickFilter(filter, label) {
  document.getElementById('quickTitle').innerHTML = `<i class="fas fa-filter" style="color:var(--p)"></i> ${label}`;
  let docs;
  if (filter === 'all') docs = [...DB.docs];
  else if (filter === 'users') {
    document.getElementById('quickTitle').innerHTML = `<i class="fas fa-users" style="color:var(--p)"></i> All Users`;
    document.getElementById('quickTb').innerHTML = DB.users.map(u => `<tr><td>${u.name}</td><td>${u.dept}</td><td><span class="badge ${u.role==='admin'?'bp':'bc'}">${u.role}</span></td><td>${u.u}</td></tr>`).join('');
    openMo('moQuick'); return;
  } else if (filter.startsWith('fy_')) {
    const be = filter.replace('fy_', ''); docs = DB.docs.filter(d => d.fiscal === be);
  } else { docs = DB.docs.filter(d => d.status === filter); }

  document.getElementById('quickTb').innerHTML = docs.length ? [...docs].reverse().map(d => `<tr>
    <td><code style="font-size:11px">${d.fsdNo}</code></td>
    <td class="tdl" onclick="closeMo('moQuick');openDet(${d.id})" style="max-width:240px">${d.subject}</td>
    <td>${sbadge(d.status)}</td><td style="white-space:nowrap">${d.fsdDate}</td>
  </tr>`).join('') : `<tr><td colspan="4"><div class="empty" style="padding:20px"><p>No documents</p></div></td></tr>`;
  openMo('moQuick');
}

// ─────────────────────────────────────
// ALL DOCUMENTS
// ─────────────────────────────────────
function renderDocs(el) {
  el.innerHTML = `
  <div class="card" style="margin-bottom:14px"><div class="cb" style="padding:14px 18px">
    <div class="fb">
      <div class="fg2"><label>From</label><input type="date" class="fi" id="fFrom" onchange="refDocs()"></div>
      <div class="fg2"><label>To</label><input type="date" class="fi" id="fTo" onchange="refDocs()"></div>
      <div class="fg2"><label>Status</label><select class="fi" id="fSt" onchange="refDocs()">
        <option value="">All Status</option>${ST_ALL.map(k=>`<option value="${k}">${SM[k].label}</option>`).join('')}
      </select></div>
      <div class="fg2"><label>Search</label><input type="text" class="fi" id="fSrch" placeholder="Subject / FSD No..." oninput="refDocs()"></div>
      <button class="btn btn-ol btn-sm" style="margin-top:22px" onclick="clrF()"><i class="fas fa-times"></i> Clear</button>
    </div>
  </div></div>
  <div class="card"><div class="ch">
    <h3><i class="fas fa-file-alt" style="color:var(--p)"></i> All Documents</h3>
    <button class="btn btn-p btn-sm" onclick="openAddDoc()"><i class="fas fa-plus"></i> Add Document</button>
  </div>
  <div class="cb"><div class="tw"><table>
    <thead><tr><th>DCAL No</th><th>DCAL Date</th><th>FSD No</th><th>FSD Date</th><th>Doc No</th><th>Doc Date</th><th style="min-width:190px">Subject</th><th>Status</th><th>Files</th><th>Manage</th></tr></thead>
    <tbody id="docTb"></tbody>
  </table></div></div></div>`;
  refDocs();
}
function getFilt(mine = false) {
  let docs = mine ? DB.docs.filter(d => d.uid === CU.id) : [...DB.docs];
  const from = document.getElementById('fFrom')?.value;
  const to   = document.getElementById('fTo')?.value;
  const st   = document.getElementById('fSt')?.value;
  const srch = (document.getElementById('fSrch')?.value || '').toLowerCase();
  if (from) docs = docs.filter(d => d.fsdDate >= from);
  if (to)   docs = docs.filter(d => d.fsdDate <= to);
  if (st)   docs = docs.filter(d => d.status === st);
  if (srch) docs = docs.filter(d => d.subject.toLowerCase().includes(srch) || (d.fsdNo||'').toLowerCase().includes(srch));
  return docs.reverse();
}
function refDocs() {
  const tb = document.getElementById('docTb'); if (!tb) return;
  const docs = getFilt();
  if (!docs.length) { tb.innerHTML = `<tr><td colspan="10"><div class="empty"><i class="fas fa-inbox"></i><p>No documents found</p></div></td></tr>`; return; }
  tb.innerHTML = docs.map(d => `<tr>
    <td><code style="font-size:11px">${d.dcalNo}</code></td>
    <td style="white-space:nowrap">${d.dcalDate}</td>
    <td><code style="font-size:11px">${d.fsdNo}</code></td>
    <td style="white-space:nowrap">${d.fsdDate}</td>
    <td style="font-size:11px">${d.docNo||'-'}</td>
    <td style="white-space:nowrap">${d.docDate||'-'}</td>
    <td class="tdl" style="max-width:210px;white-space:normal" onclick="openDet(${d.id})">${d.subject}</td>
    <td>${sbadge(d.status)}</td>
    <td><div style="display:flex;gap:3px;flex-wrap:wrap">${d.files.map(f => `<span onclick="viewFile('${f.name}','${encodeURIComponent(f.url||'')}','${f.type||''}')" style="cursor:pointer" title="${f.name}">${ficon(f.type)}</span>`).join('')}</div></td>
    <td><div style="display:flex;gap:3px">
      <button class="btn btn-ol btn-sm btn-ico" onclick="openDet(${d.id})" title="View"><i class="fas fa-eye"></i></button>
      <button class="btn btn-c btn-sm btn-ico" onclick="openStMo(${d.id})" title="Update Status"><i class="fas fa-exchange-alt"></i></button>
      <button class="btn btn-ol btn-sm btn-ico" onclick="openEditDoc(${d.id})" title="Edit"><i class="fas fa-edit"></i></button>
      <button class="btn btn-d btn-sm btn-ico" onclick="delDoc(${d.id})" title="Delete"><i class="fas fa-trash"></i></button>
    </div></td>
  </tr>`).join('');
}
function clrF() { ['fFrom','fTo','fSrch'].forEach(id => { const e=document.getElementById(id); if(e) e.value=''; }); const s=document.getElementById('fSt'); if(s) s.value=''; refDocs(); }

// ─────────────────────────────────────
// DOCUMENT DETAIL
// ─────────────────────────────────────
function openDet(id) {
  const d = DB.docs.find(x => x.id === id); if (!d) return;
  const s = SM[d.status] || SM.head;
  document.getElementById('detBody').innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 16px;background:var(--g50);border-radius:var(--r);margin-bottom:16px">
      <span class="badge ${s.cls}"><i class="fas ${s.icon}"></i> ${s.label}</span>
      ${d.statusNote ? `<span style="font-size:12px;color:var(--g500)">· ${d.statusNote}</span>` : ''}
    </div>
    <div class="det-grid">
      <div class="det-item"><div class="det-lbl">DCAL No</div><div class="det-val">${d.dcalNo}</div></div>
      <div class="det-item"><div class="det-lbl">DCAL Date</div><div class="det-val">${d.dcalDate}</div></div>
      <div class="det-item"><div class="det-lbl">FSD No</div><div class="det-val">${d.fsdNo}</div></div>
      <div class="det-item"><div class="det-lbl">FSD Date</div><div class="det-val">${d.fsdDate}</div></div>
      <div class="det-item"><div class="det-lbl">Document No</div><div class="det-val">${d.docNo||'-'}</div></div>
      <div class="det-item"><div class="det-lbl">Document Date</div><div class="det-val">${d.docDate||'-'}</div></div>
      <div class="det-item" style="grid-column:1/-1"><div class="det-lbl">Subject</div><div class="det-val" style="font-size:14px;font-weight:600">${d.subject}</div></div>
      <div class="det-item"><div class="det-lbl">Year (พศ./คศ.)</div><div class="det-val">${d.fiscal} / ${parseInt(d.fiscal)-543}</div></div>
      <div class="det-item"><div class="det-lbl">Uploaded By</div><div class="det-val">${DB.users.find(u=>u.id===d.uid)?.name||'-'}</div></div>
    </div>
    <div style="font-size:11px;font-weight:600;color:var(--g500);margin-bottom:10px;text-transform:uppercase;letter-spacing:.5px">Status Timeline</div>
    <div class="pipe" style="background:var(--g50);padding:12px;border-radius:var(--r);margin-bottom:16px">${buildTimeline(d.status)}</div>
    <div style="font-size:11px;font-weight:600;color:var(--g500);margin-bottom:8px;text-transform:uppercase;letter-spacing:.5px">Attachments (${d.files.length})</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px">
      ${d.files.length ? d.files.map(f => `<div class="fi2" style="cursor:pointer" onclick="viewFile('${f.name}','${encodeURIComponent(f.url||'')}','${f.type||''}')">
        ${ficon(f.type)}<span class="fn" style="max-width:160px">${f.name}</span><i class="fas fa-eye" style="font-size:11px;color:var(--g400)"></i>
      </div>`).join('') : `<span style="color:var(--g400);font-size:13px">No attachments</span>`}
    </div>`;
  document.getElementById('detStBtn').onclick = () => { closeMo('moDet'); openStMo(id); };
  openMo('moDet');
}

function buildTimeline(curStatus) {
  const pelGroup = ['pel','ops','air'];
  const isPelGroup = pelGroup.includes(curStatus);
  const midSm = isPelGroup ? SM[curStatus] : null;
  const steps = [
    {key:'head', sm:SM.head},
    {key:'mid',  sm:midSm, label:midSm?midSm.label:'Pel / Ops / Air', icon:midSm?midSm.icon:'fa-users-cog'},
    {key:'dg',   sm:SM.dg},
    {key:'done', sm:SM.done},
  ];
  const orderMap = {head:0,pel:1,ops:1,air:1,dg:2,done:3};
  const curOrder = orderMap[curStatus] ?? 0;
  return steps.map((st, i) => {
    const cls = i < curOrder ? 'done' : i === curOrder ? 'active' : 'pending';
    const icon = st.sm ? st.sm.icon : st.icon;
    const lbl  = st.sm ? st.sm.label : st.label;
    return `<div class="ps ${cls}"><div class="pd"><i class="fas ${icon}"></i></div><div class="pl">${lbl}</div>${i===curOrder?'<div style="font-size:9px;color:var(--p);margin-top:2px">▲ Current</div>':''}</div>`;
  }).join('');
}

// ─────────────────────────────────────
// STATUS UPDATE
// ─────────────────────────────────────
function openStMo(id) {
  eSid = id;
  const d = DB.docs.find(x => x.id === id); if (!d) return;
  document.getElementById('stSel').value = d.status;
  document.getElementById('stNote').value = d.statusNote || '';
  openMo('moSt');
}
function saveStatus() {
  const d = DB.docs.find(x => x.id === eSid); if (!d) return;
  showSpin();
  setTimeout(() => {
    d.status = document.getElementById('stSel').value;
    d.statusNote = document.getElementById('stNote').value.trim();
    hideSpin(); closeMo('moSt'); refDocs(); refMyDocs();
    Swal.fire({icon:'success',title:'Status Updated',toast:true,position:'top-end',showConfirmButton:false,timer:2000});
  }, 400);
}

// ─────────────────────────────────────
// FILE VIEWER (PDF inline)
// ─────────────────────────────────────
function viewFile(name, encUrl, type) {
  const url = decodeURIComponent(encUrl || '');
  const isPDF = (type === 'pdf' || name.toLowerCase().endsWith('.pdf'));
  if (isPDF && url && url !== '#') {
    document.getElementById('pdfTit').textContent = name;
    document.getElementById('pdfFrame').src = url;
    document.getElementById('pdfOpenBtn').onclick = () => window.open(url, '_blank');
    openMo('moPDF');
  } else if (isPDF) {
    Swal.fire({icon:'info', title:name, text:'PDF stored in Google Drive. No direct URL yet.', confirmButtonColor:'var(--p)'});
  } else {
    Swal.fire({title:name, html:`<div style="padding:16px;text-align:center">${ficon(type)}<p style="color:var(--g500);font-size:13px;margin-top:12px">Use Download to access this file.</p></div>`,
      showCancelButton:true,confirmButtonText:'<i class="fas fa-download"></i> Download',cancelButtonText:'Close',confirmButtonColor:'var(--p)'})
    .then(r => { if (r.isConfirmed && url && url !== '#') window.open(url, '_blank'); });
  }
}

// ─────────────────────────────────────
// TRACKING
// ─────────────────────────────────────
function renderTrack(el, tab = 'all', myOnly = false) {
  activeTrackTab = tab;
  const allDocs = myOnly ? DB.docs.filter(d => d.uid === CU.id) : DB.docs;
  const cnt = {all:allDocs.length}; ST_ALL.forEach(k => { cnt[k] = allDocs.filter(d=>d.status===k).length; });
  const tabs = [
    {key:'all',  label:'All',       icon:'fa-list',         cls:'tt-all'},
    {key:'head', label:'Head FSD',  icon:'fa-user-tie',     cls:'tt-head'},
    {key:'pel',  label:'Pel',       icon:'fa-user-tag',     cls:'tt-pel'},
    {key:'ops',  label:'Ops',       icon:'fa-cogs',         cls:'tt-ops'},
    {key:'air',  label:'Air',       icon:'fa-plane',        cls:'tt-air'},
    {key:'dg',   label:'DG',        icon:'fa-stamp',        cls:'tt-dg'},
    {key:'done', label:'Completed', icon:'fa-check-circle', cls:'tt-done'},
  ];
  el.innerHTML = `
  <div class="track-tabs">${tabs.map(t => `<button class="track-tab ${t.cls}${activeTrackTab===t.key?' active':''}" onclick="switchTrackTab('${t.key}',${myOnly})">
    <i class="fas ${t.icon}"></i> ${t.label}
    <span style="background:rgba(0,0,0,.15);padding:1px 7px;border-radius:20px;font-size:10px">${cnt[t.key]||0}</span>
  </button>`).join('')}</div>
  <div id="tkBody">${buildTkCards(allDocs, activeTrackTab)}</div>`;
}
function switchTrackTab(tab, myOnly) {
  activeTrackTab = tab;
  const allDocs = myOnly ? DB.docs.filter(d => d.uid === CU.id) : DB.docs;
  document.querySelectorAll('.track-tab').forEach(b => b.classList.remove('active'));
  const tabKeys = ['all','head','pel','ops','air','dg','done'];
  const tabCls  = ['tt-all','tt-head','tt-pel','tt-ops','tt-air','tt-dg','tt-done'];
  const idx = tabKeys.indexOf(tab);
  document.querySelectorAll('.track-tab').forEach(b => { if (b.classList.contains(tabCls[idx])) b.classList.add('active'); });
  const tb = document.getElementById('tkBody'); if (tb) tb.innerHTML = buildTkCards(allDocs, tab);
}
function buildTkCards(allDocs, tab) {
  const docs = tab === 'all' ? [...allDocs].reverse() : allDocs.filter(d => d.status === tab).reverse();
  if (!docs.length) return `<div class="empty"><i class="fas fa-route"></i><p>No documents in this category</p></div>`;
  return docs.map(d => {
    const s = SM[d.status] || SM.head;
    return `<div class="tc">
      <div class="tc-h" onclick="tkTog(this)">
        <div style="min-width:0;flex:1"><div class="tc-dn">${d.fsdNo}</div><div class="tc-ds">${d.subject}</div><div class="tc-dm">${d.fsdDate}</div></div>
        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
          <span class="badge ${s.cls}"><i class="fas ${s.icon}"></i> ${s.label}</span>
          <i class="fas fa-chevron-down" style="color:var(--g400);font-size:11px;transition:.2s"></i>
        </div>
      </div>
      <div class="tc-b">
        <div class="pipe" style="background:var(--g50);padding:10px;border-radius:var(--r)">${buildTimeline(d.status)}</div>
        ${d.statusNote ? `<div style="background:#FFFDE7;border:1px solid #FBC02D;border-radius:var(--r);padding:9px 13px;font-size:12.5px;margin-top:8px"><i class="fas fa-sticky-note" style="color:var(--yw);margin-right:6px"></i>${d.statusNote}</div>` : ''}
        <div style="margin-top:10px;display:flex;gap:8px;justify-content:flex-end">
          <button class="btn btn-ol btn-sm" onclick="openDet(${d.id})"><i class="fas fa-eye"></i> Detail</button>
          <button class="btn btn-c btn-sm" onclick="openStMo(${d.id})"><i class="fas fa-exchange-alt"></i> Update</button>
        </div>
      </div>
    </div>`;
  }).join('');
}
function tkTog(h) { const b=h.nextElementSibling; const ic=h.querySelector('.fa-chevron-down'); b.classList.toggle('open'); if(ic) ic.style.transform=b.classList.contains('open')?'rotate(180deg)':''; }

// ─────────────────────────────────────
// USERS (Admin only)
// ─────────────────────────────────────
function renderUsers(el) {
  el.innerHTML = `<div class="card"><div class="ch"><h3><i class="fas fa-users" style="color:var(--p)"></i> User Management</h3>
    <button class="btn btn-p btn-sm" onclick="openAddUser()"><i class="fas fa-plus"></i> Add User</button></div>
    <div class="cb"><div class="tw"><table><thead><tr><th>#</th><th>Username</th><th>Full Name</th><th>Department</th><th>Role</th><th>Manage</th></tr></thead><tbody id="userTb"></tbody></table></div></div></div>`;
  refUsers();
}
function refUsers() {
  const tb = document.getElementById('userTb'); if (!tb) return;
  tb.innerHTML = DB.users.map((u, i) => `<tr><td>${i+1}</td><td><strong>${u.u}</strong></td><td>${u.name}</td><td>${u.dept}</td>
    <td><span class="badge ${u.role==='admin'?'bp':'bc'}">${u.role==='admin'?'<i class="fas fa-shield-alt"></i> Admin':'<i class="fas fa-user"></i> Staff'}</span></td>
    <td><div style="display:flex;gap:4px"><button class="btn btn-ol btn-sm btn-ico" onclick="openEditUser(${u.id})"><i class="fas fa-edit"></i></button><button class="btn btn-d btn-sm btn-ico" onclick="delUser(${u.id})"><i class="fas fa-trash"></i></button></div></td></tr>`).join('');
}
function openAddUser() { eUid=null; document.getElementById('moUT').textContent='Add User'; ['fu','fp','fn','fd'].forEach(id=>document.getElementById(id).value=''); document.getElementById('frl').value='staff'; openMo('moUser'); }
function openEditUser(id) { const u=DB.users.find(x=>x.id===id); if(!u) return; eUid=id; document.getElementById('moUT').textContent='Edit User'; document.getElementById('fu').value=u.u; document.getElementById('fp').value=u.p; document.getElementById('fn').value=u.name; document.getElementById('fd').value=u.dept; document.getElementById('frl').value=u.role; openMo('moUser'); }
function saveUser() {
  const u=document.getElementById('fu').value.trim(),p=document.getElementById('fp').value.trim(),n=document.getElementById('fn').value.trim(),d=document.getElementById('fd').value.trim(),r=document.getElementById('frl').value;
  if(!u||!p||!n||!d){Swal.fire({icon:'warning',title:'Please fill all required fields'});return;}
  if(eUid){const usr=DB.users.find(x=>x.id===eUid);if(usr)Object.assign(usr,{u,p,name:n,dept:d,role:r});}
  else DB.users.push({id:DB.nid.u++,u,p,name:n,dept:d,role:r});
  closeMo('moUser'); refUsers();
  Swal.fire({icon:'success',title:'Saved',toast:true,position:'top-end',showConfirmButton:false,timer:1800});
}
function delUser(id) {
  Swal.fire({title:'Delete user?',icon:'warning',showCancelButton:true,confirmButtonText:'Delete',cancelButtonText:'Cancel',confirmButtonColor:'var(--rd)'})
  .then(r=>{if(r.isConfirmed){DB.users=DB.users.filter(x=>x.id!==id);refUsers();}});
}

// ─────────────────────────────────────
// ADD / EDIT DOCUMENT + UPLOAD
// ─────────────────────────────────────
function openAddDoc() {
  eDid = null; document.getElementById('moDT').textContent = 'Add Document';
  ['dDcal','dDcalD','dFsd','dFsdD','dDocN','dDocD','dSubj'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('dSt').value = 'head';
  selFiles = []; renderFL(); openMo('moDoc');
}
function openEditDoc(id) {
  const d = DB.docs.find(x => x.id === id); if (!d) return;
  eDid = id; document.getElementById('moDT').textContent = 'Edit Document';
  document.getElementById('dDcal').value = d.dcalNo; document.getElementById('dDcalD').value = d.dcalDate;
  document.getElementById('dFsd').value = d.fsdNo;   document.getElementById('dFsdD').value = d.fsdDate;
  document.getElementById('dDocN').value = d.docNo||''; document.getElementById('dDocD').value = d.docDate||'';
  document.getElementById('dSubj').value = d.subject;  document.getElementById('dSt').value = d.status||'head';
  selFiles = d.files.map(f => ({...f, existing:true, size:0})); renderFL(); openMo('moDoc');
}

async function saveDoc() {
  const dcalNo  = document.getElementById('dDcal').value.trim();
  const dcalDate = document.getElementById('dDcalD').value;
  const fsdNo   = document.getElementById('dFsd').value.trim();
  const fsdDate = document.getElementById('dFsdD').value;
  const subject = document.getElementById('dSubj').value.trim();
  if (!dcalNo || !dcalDate || !fsdNo || !fsdDate || !subject) {
    Swal.fire({icon:'warning',title:'Please fill all required fields'}); return;
  }
  closeMo('moDoc');
  showSpin('Saving document...');

  // Upload new files
  const uploadedFiles = [];
  for (const f of selFiles) {
    if (f.existing) { uploadedFiles.push({name:f.name,type:f.type,url:f.url||'#'}); continue; }
    if (GAS_URL && f.fileObj) {
      setSpinTx(`Uploading ${f.name}...`);
      const res = await uploadFileToDrive(f.fileObj);
      uploadedFiles.push({name:f.name, type:f.type, url:res?.viewUrl||res?.url||'#', driveId:res?.id||''});
    } else {
      // Demo: use blob URL (local only)
      uploadedFiles.push({name:f.name, type:f.type, url:f.url||'#'});
    }
  }

  setSpinTx('Saving...');
  const docData = {dcalNo,dcalDate,fsdNo,fsdDate,docNo:document.getElementById('dDocN').value.trim(),
    docDate:document.getElementById('dDocD').value,subject,status:document.getElementById('dSt').value,
    statusNote:'',files:uploadedFiles,uid:CU.id,fiscal:toFY(fsdDate)};

  if (eDid) { const d=DB.docs.find(x=>x.id===eDid); if(d) Object.assign(d,docData); }
  else       { DB.docs.push({id:DB.nid.d++,...docData}); }

  hideSpin(); refDocs(); refMyDocs();
  Swal.fire({icon:'success', title: GAS_URL ? 'Saved to Google Drive!' : 'Document saved (Demo Mode)', toast:true, position:'top-end', showConfirmButton:false, timer:2500});
}

async function uploadFileToDrive(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = async e => {
      const b64 = e.target.result.split(',')[1];
      try {
        const resp = await fetch(GAS_URL, {method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({action:'uploadFile',fileName:file.name,mimeType:file.type||'application/octet-stream',fileData:b64,folderId:DRIVE_FOLDER_ID})});
        resolve(await resp.json());
      } catch (err) { resolve(null); }
    };
    reader.readAsDataURL(file);
  });
}

function delDoc(id) {
  const d = DB.docs.find(x => x.id === id); if (!d) return;
  Swal.fire({title:'Delete document?',text:d.subject,icon:'warning',showCancelButton:true,confirmButtonText:'Delete',cancelButtonText:'Cancel',confirmButtonColor:'var(--rd)'})
  .then(r => { if (r.isConfirmed) { DB.docs = DB.docs.filter(x => x.id !== id); refDocs(); refMyDocs(); } });
}

// ─────────────────────────────────────
// STAFF DASHBOARD
// ─────────────────────────────────────
function renderSDash(el) {
  const mine = DB.docs.filter(d => d.uid === CU.id);
  const cnt = {}; ST_ALL.forEach(k => { cnt[k] = mine.filter(d=>d.status===k).length; });
  el.innerHTML = `
  <div class="sg" style="max-width:760px">
    <div class="sc" onclick="showQuickFilter('all','All Documents')"><div class="sci b"><i class="fas fa-file-alt"></i></div><div><div class="sc-v">${DB.docs.length}</div><div class="sc-l">Total Docs</div></div></div>
    <div class="sc"><div class="sci o"><i class="fas fa-folder-open"></i></div><div><div class="sc-v">${mine.length}</div><div class="sc-l">My Documents</div></div></div>
    <div class="sc"><div class="sci g"><i class="fas fa-check-circle"></i></div><div><div class="sc-v">${cnt.done}</div><div class="sc-l">Completed</div></div></div>
  </div>
  <div class="card"><div class="ch"><h3><i class="fas fa-clock" style="color:var(--og)"></i> My Recent Documents</h3></div>
  <div class="cb"><div class="tw"><table>
    <thead><tr><th>FSD No</th><th>Subject</th><th>Status</th><th>Date</th><th>Files</th></tr></thead>
    <tbody>${[...mine].reverse().slice(0,5).map(d => `<tr>
      <td><code style="font-size:11px">${d.fsdNo}</code></td>
      <td class="tdl" onclick="openDet(${d.id})" style="max-width:220px">${d.subject}</td>
      <td>${sbadge(d.status)}</td><td style="white-space:nowrap">${d.fsdDate}</td>
      <td><div style="display:flex;gap:3px">${d.files.map(f=>`<span onclick="viewFile('${f.name}','${encodeURIComponent(f.url||'')}','${f.type||''}')" style="cursor:pointer">${ficon(f.type)}</span>`).join('')}</div></td>
    </tr>`).join('') || `<tr><td colspan="5"><div class="empty" style="padding:20px"><p>No documents yet</p></div></td></tr>`}
    </tbody>
  </table></div></div></div>`;
}

function renderMyDocs(el) {
  el.innerHTML = `<div class="card"><div class="ch"><h3><i class="fas fa-folder-open" style="color:var(--og)"></i> My Documents</h3>
    <button class="btn btn-p btn-sm" onclick="openAddDoc()"><i class="fas fa-plus"></i> Add Document</button></div>
    <div class="cb"><div class="tw"><table>
      <thead><tr><th>FSD No</th><th>FSD Date</th><th style="min-width:180px">Subject</th><th>Status</th><th>Files</th><th>Manage</th></tr></thead>
      <tbody id="myDocTb"></tbody>
    </table></div></div></div>`;
  refMyDocs();
}
function refMyDocs() {
  const tb = document.getElementById('myDocTb'); if (!tb) return;
  const docs = [...DB.docs.filter(d => d.uid === CU.id)].reverse();
  if (!docs.length) { tb.innerHTML = `<tr><td colspan="6"><div class="empty"><i class="fas fa-inbox"></i><p>No documents yet</p></div></td></tr>`; return; }
  tb.innerHTML = docs.map(d => `<tr>
    <td><code style="font-size:11px">${d.fsdNo}</code></td>
    <td style="white-space:nowrap">${d.fsdDate}</td>
    <td class="tdl" style="max-width:200px;white-space:normal" onclick="openDet(${d.id})">${d.subject}</td>
    <td>${sbadge(d.status)}</td>
    <td><div style="display:flex;gap:3px;flex-wrap:wrap">${d.files.map(f=>`<span onclick="viewFile('${f.name}','${encodeURIComponent(f.url||'')}','${f.type||''}')" style="cursor:pointer" title="${f.name}">${ficon(f.type)}</span>`).join('')}</div></td>
    <td><div style="display:flex;gap:3px">
      <button class="btn btn-ol btn-sm btn-ico" onclick="openDet(${d.id})"><i class="fas fa-eye"></i></button>
      <button class="btn btn-g btn-sm btn-ico" title="Download" onclick="dlDoc(${d.id})"><i class="fas fa-download"></i></button>
      <button class="btn btn-ol btn-sm btn-ico" onclick="openEditDoc(${d.id})"><i class="fas fa-edit"></i></button>
      <button class="btn btn-d btn-sm btn-ico" onclick="delDoc(${d.id})"><i class="fas fa-trash"></i></button>
    </div></td>
  </tr>`).join('');
}
function dlDoc(id) { const d=DB.docs.find(x=>x.id===id); if(!d||!d.files.length){Swal.fire({icon:'info',title:'No files attached'});return;} d.files.forEach(f=>{if(f.url&&f.url!=='#')window.open(f.url,'_blank');}); }

function renderProfile(el) {
  el.innerHTML = `<div class="card" style="max-width:460px"><div class="ch"><h3><i class="fas fa-user-edit" style="color:var(--cy)"></i> Edit Profile</h3></div><div class="cb">
    <div class="fr"><div class="ff"><label>Username</label><input id="pu" value="${CU.u}"></div></div>
    <div class="fr"><div class="ff"><label>New Password <span style="font-weight:400;color:var(--g400)">(leave blank to keep)</span></label><input type="password" id="pp" placeholder="New password"></div></div>
    <div class="fr"><div class="ff"><label>Full Name</label><input id="pn" value="${CU.name}"></div></div>
    <div class="fr"><div class="ff"><label>Department</label><input id="pdpt" value="${DB.users.find(u=>u.id===CU.id)?.dept||''}"></div></div>
    <button class="btn btn-p" onclick="saveProfile()"><i class="fas fa-save"></i> Save Changes</button>
  </div></div>`;
}
function saveProfile() {
  const u=document.getElementById('pu').value.trim(),p=document.getElementById('pp').value.trim(),n=document.getElementById('pn').value.trim(),dpt=document.getElementById('pdpt').value.trim();
  if(!u||!n){Swal.fire({icon:'warning',title:'Username and name required'});return;}
  const usr=DB.users.find(x=>x.id===CU.id);if(usr){usr.u=u;usr.name=n;usr.dept=dpt;if(p)usr.p=p;}
  CU.u=u;CU.name=n;const ini=initials(n);['sbAva','tAva'].forEach(id=>document.getElementById(id).textContent=ini);document.getElementById('sbName').textContent=n;
  Swal.fire({icon:'success',title:'Profile updated',toast:true,position:'top-end',showConfirmButton:false,timer:1800});
}

// ─────────────────────────────────────
// STATISTICS FSD (Spreadsheet)
// ─────────────────────────────────────
function goStatsPage() {
  deactivateAll();
  const ni = document.getElementById('ni-stats'); if (ni) ni.classList.add('active');
  document.getElementById('tTitle').textContent = '📊 Statistics FSD';
  let el = document.getElementById('pg-stats');
  if (!el) { el=document.createElement('div'); el.className='pg'; el.id='pg-stats'; document.getElementById('contentArea').appendChild(el); }
  el.classList.add('active');
  renderStats(el);
}
function renderStats(container) {
  const pg = ssPages.find(p => p.id === activeSSPage) || ssPages[0];
  const readOnly = CU.role === 'staff';
  const rows = pg.data.length, cols = pg.data[0]?.length || 12;

  let tableHtml = `<table class="ss-table" id="ssTable"><thead><tr><th class="row-hd">&nbsp;</th>`;
  for (let c = 0; c < cols; c++) tableHtml += `<th class="col-hd" id="ch-${c}" onclick="selectCol(${c})">${COLS[c] || (c + 1)}</th>`;
  tableHtml += `</tr></thead><tbody>`;
  for (let r = 0; r < rows; r++) {
    tableHtml += `<tr><td class="row-num" id="rh-${r}" onclick="selectRow(${r})">${r + 1}</td>`;
    for (let c = 0; c < cols; c++) {
      const val = pg.data[r][c] || '';
      const lnk = pg.links?.[`${r},${c}`];
      const sty = pg.cellStyles?.[`${r},${c}`] || '';
      const isLink = !!lnk;
      tableHtml += `<td id="cell-${r}-${c}" class="${isLink?'has-link':''}" onclick="cellClick(${r},${c})" ondblclick="cellDblClick(${r},${c})">`;
      if (isLink) {
        tableHtml += `<a href="${lnk}" target="_blank" style="display:block;padding:0 5px;height:26px;line-height:26px;color:var(--p);text-decoration:underline;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${lnk}">${val||lnk}</a>`;
      } else {
        tableHtml += `<input class="cell-input" id="inp-${r}-${c}" value="${(val||'').replace(/"/g,'&quot;')}" ${readOnly?'readonly':''} onchange="cellChange(${r},${c},this.value)" onkeydown="cellKey(event,${r},${c})" onfocus="cellFocus(${r},${c})">`;
      }
      tableHtml += `</td>`;
    }
    tableHtml += `</tr>`;
  }
  tableHtml += `</tbody></table>`;

  const toolbarHtml = readOnly ? `<div class="ss-toolbar"><span style="font-size:12px;color:var(--g500)"><i class="fas fa-lock" style="color:var(--og)"></i> View Only — Staff cannot edit Statistics FSD</span></div>` : `
  <div class="ss-toolbar">
    <div class="tb-group">
      <button class="tb-btn" onclick="fmtBold()" title="Bold"><b>B</b></button>
      <button class="tb-btn" onclick="fmtItalic()" title="Italic"><i>I</i></button>
      <button class="tb-btn" onclick="fmtUnderline()" title="Underline"><u>U</u></button>
    </div>
    <div class="tb-group">
      <button class="tb-btn" onclick="insertSSRow()" title="Add Row"><i class="fas fa-plus"></i> Row</button>
      <button class="tb-btn" onclick="insertSSCol()" title="Add Column"><i class="fas fa-plus"></i> Col</button>
      <button class="tb-btn" onclick="delSSRow()" title="Delete Row"><i class="fas fa-minus"></i> Row</button>
      <button class="tb-btn" onclick="delSSCol()" title="Delete Column"><i class="fas fa-minus"></i> Col</button>
    </div>
    <div class="tb-group">
      <button class="tb-btn" onclick="insertLinkPrompt()" title="Insert Link"><i class="fas fa-link"></i> Link</button>
      <button class="tb-btn" onclick="clearLink()" title="Remove Link"><i class="fas fa-unlink"></i></button>
    </div>
    <div class="tb-group">
      <button class="tb-btn" onclick="exportSSCSV()" title="Export CSV"><i class="fas fa-download"></i> CSV</button>
      <button class="tb-btn" onclick="importSSCSVPrompt()" title="Import CSV"><i class="fas fa-upload"></i> Import</button>
      <input type="file" id="csvImport" accept=".csv" style="display:none" onchange="importSSCSV(this)">
    </div>
    <div class="tb-group">
      <select onchange="addSheetFromViewer()" id="sheetViewerUrl" style="border:1px solid var(--g300);border-radius:4px;padding:3px 7px;font-family:'Kanit',sans-serif;font-size:12px;outline:none">
        <option value="">+ Add Google Sheet...</option>
      </select>
      <button class="tb-btn btn-ol" onclick="openMo('moSheet')" title="Add Google Sheet"><i class="fas fa-table" style="color:var(--gn)"></i></button>
    </div>
  </div>`;

  container.innerHTML = `
  <div class="ss-wrap">
    ${toolbarHtml}
    <div class="formula-bar">
      <div class="cell-ref" id="cellRef">A1</div>
      <div style="width:1px;height:18px;background:var(--g300)"></div>
      <input class="formula-input" id="formulaBar" placeholder="Enter value or formula..." ${readOnly?'readonly':''} onchange="formulaBarChange()" oninput="formulaBarInput()">
    </div>
    <div class="ss-grid-wrap">${tableHtml}</div>
    <div class="ss-tabs">
      ${ssPages.map(p => `<div class="ss-tab${p.id===activeSSPage?' active':''}" onclick="switchSSTab(${p.id})" ondblclick="renSSPage(${p.id})">
        ${p.name}${!readOnly&&ssPages.length>1?`<button class="tab-del" onclick="event.stopPropagation();delSSPage(${p.id})" title="Delete sheet"><i class="fas fa-times"></i></button>`:''}
      </div>`).join('')}
      ${!readOnly?`<div class="ss-tab-add" onclick="addSSPage()" title="Add sheet"><i class="fas fa-plus"></i></div>`:''}
    </div>
  </div>`;
  // Focus first cell
  if (!readOnly) setTimeout(() => { const inp=document.getElementById('inp-0-0'); if(inp) cellFocus(0,0); }, 50);
}

// Cell interactions
function cellFocus(r, c) {
  activeCell = {r, c};
  document.querySelectorAll('.ss-table td').forEach(t => t.classList.remove('active-cell'));
  const td = document.getElementById(`cell-${r}-${c}`); if (td) td.classList.add('active-cell');
  const pg = ssPages.find(p => p.id === activeSSPage);
  const colLbl = COLS[c] || (c+1); const rowLbl = r+1;
  const ref = document.getElementById('cellRef'); if (ref) ref.textContent = `${colLbl}${rowLbl}`;
  const fb = document.getElementById('formulaBar'); if (fb && pg) fb.value = pg.data[r]?.[c] || '';
}
function cellClick(r, c) { const inp = document.getElementById(`inp-${r}-${c}`); if (inp) { inp.focus(); cellFocus(r,c); } }
function cellDblClick(r, c) { const inp = document.getElementById(`inp-${r}-${c}`); if (inp) inp.select(); }
function cellChange(r, c, val) { const pg=ssPages.find(p=>p.id===activeSSPage); if(pg&&pg.data[r]) pg.data[r][c]=val; }
function cellKey(e, r, c) {
  if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); const inp=document.getElementById(`inp-${r+1}-${c}`); if(inp){inp.focus();cellFocus(r+1,c);} }
  else if (e.key === 'ArrowUp') { e.preventDefault(); const inp=document.getElementById(`inp-${r-1}-${c}`); if(inp){inp.focus();cellFocus(r-1,c);} }
  else if (e.key === 'Tab') { e.preventDefault(); const inp=document.getElementById(`inp-${r}-${c+1}`); if(inp){inp.focus();cellFocus(r,c+1);} }
  else if (e.key === 'ArrowRight' && e.ctrlKey) { const inp=document.getElementById(`inp-${r}-${c+1}`); if(inp){e.preventDefault();inp.focus();cellFocus(r,c+1);} }
  else if (e.key === 'ArrowLeft' && e.ctrlKey) { const inp=document.getElementById(`inp-${r}-${c-1}`); if(inp){e.preventDefault();inp.focus();cellFocus(r,c-1);} }
}
function formulaBarInput() { if (!activeCell) return; const fb=document.getElementById('formulaBar'); const inp=document.getElementById(`inp-${activeCell.r}-${activeCell.c}`); if(inp&&fb) inp.value=fb.value; }
function formulaBarChange() { if (!activeCell) return; const fb=document.getElementById('formulaBar'); cellChange(activeCell.r, activeCell.c, fb.value); }
function selectCol(c) { document.querySelectorAll('.ss-table td:not(.row-num)').forEach((td,i)=>{ const col=i%(ssPages.find(p=>p.id===activeSSPage)?.data[0]?.length||12); if(col===c) td.classList.add('selected-cell'); else td.classList.remove('selected-cell'); }); }
function selectRow(r) { const pg=ssPages.find(p=>p.id===activeSSPage); if(!pg) return; for(let c=0;c<(pg.data[0]?.length||12);c++){const td=document.getElementById(`cell-${r}-${c}`);if(td)td.classList.add('selected-cell');} }

function insertSSRow() { const pg=ssPages.find(p=>p.id===activeSSPage); if(!pg) return; const r=activeCell?activeCell.r+1:pg.data.length; pg.data.splice(r,0,Array(pg.data[0]?.length||12).fill('')); goStatsPage(); }
function insertSSCol() { const pg=ssPages.find(p=>p.id===activeSSPage); if(!pg) return; pg.data.forEach(row=>row.push('')); goStatsPage(); }
function delSSRow() { const pg=ssPages.find(p=>p.id===activeSSPage); if(!pg||pg.data.length<=1) return; const r=activeCell?activeCell.r:pg.data.length-1; pg.data.splice(r,1); goStatsPage(); }
function delSSCol() { const pg=ssPages.find(p=>p.id===activeSSPage); if(!pg||pg.data[0]?.length<=1) return; pg.data.forEach(row=>row.pop()); goStatsPage(); }

function insertLinkPrompt() {
  if (!activeCell) { Swal.fire({icon:'info',title:'Click a cell first'}); return; }
  const pg = ssPages.find(p=>p.id===activeSSPage); if(!pg) return;
  Swal.fire({
    title:'Insert Link', html:`
    <div style="text-align:left"><label style="font-size:12px;font-weight:600;color:var(--g700)">Display Text</label>
    <input id="sLinkText" class="swal2-input" value="${pg.data[activeCell.r]?.[activeCell.c]||''}" placeholder="Link text">
    <label style="font-size:12px;font-weight:600;color:var(--g700);display:block;margin-top:8px">URL</label>
    <input id="sLinkUrl" class="swal2-input" placeholder="https://..."></div>`,
    showCancelButton:true,confirmButtonText:'Insert',confirmButtonColor:'var(--p)'
  }).then(res => {
    if (res.isConfirmed) {
      const txt=document.getElementById('sLinkText').value.trim();
      const url=document.getElementById('sLinkUrl').value.trim();
      if(!url){Swal.fire({icon:'warning',title:'Please enter a URL'});return;}
      if(!pg.links) pg.links={};
      pg.links[`${activeCell.r},${activeCell.c}`]=url;
      pg.data[activeCell.r][activeCell.c]=txt||url;
      goStatsPage();
    }
  });
}
function clearLink() {
  if (!activeCell) return;
  const pg=ssPages.find(p=>p.id===activeSSPage); if(!pg||!pg.links) return;
  delete pg.links[`${activeCell.r},${activeCell.c}`];
  goStatsPage();
}

function switchSSTab(id) { activeSSPage=id; goStatsPage(); }
function addSSPage() { ssPages.push({id:ssNid,name:`Sheet ${ssNid}`,data:initSSData(30,12),cellStyles:{},links:{}}); activeSSPage=ssNid; ssNid++; goStatsPage(); }
function delSSPage(id) { if(ssPages.length<=1) return; ssPages=ssPages.filter(p=>p.id!==id); if(activeSSPage===id) activeSSPage=ssPages[0].id; goStatsPage(); }
function renSSPage(id) {
  const p=ssPages.find(x=>x.id===id); if(!p) return;
  Swal.fire({title:'Rename Sheet',input:'text',inputValue:p.name,confirmButtonText:'Rename',confirmButtonColor:'var(--p)'})
  .then(r=>{if(r.isConfirmed&&r.value.trim()){p.name=r.value.trim();goStatsPage();}});
}
function exportSSCSV() {
  const pg=ssPages.find(p=>p.id===activeSSPage); if(!pg) return;
  const csv=pg.data.map(row=>row.map(c=>(c||'').includes(',')?`"${c}"`:c).join(',')).join('\n');
  const blob=new Blob([csv],{type:'text/csv'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${pg.name}.csv`;a.click();
}
function importSSCSVPrompt() { document.getElementById('csvImport').click(); }
function importSSCSV(inp) {
  if(!inp.files[0]) return;
  const r=new FileReader(); r.onload=e=>{
    const pg=ssPages.find(p=>p.id===activeSSPage); if(!pg) return;
    const rows=e.target.result.split('\n').filter(l=>l.trim()).map(l=>l.split(',').map(c=>c.replace(/^"|"$/g,'').trim()));
    pg.data=rows; goStatsPage();
  }; r.readAsText(inp.files[0]);
  inp.value='';
}
function fmtBold() { /* visual formatting placeholder */ }
function fmtItalic() { /* visual formatting placeholder */ }
function fmtUnderline() { /* visual formatting placeholder */ }

// ─────────────────────────────────────
// CUSTOMIZE
// ─────────────────────────────────────
function renderCustomize(el) {
  const items = CU.role === 'admin' ? adminMenuItems : staffMenuItems;
  el.innerHTML = `
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px" id="custGrid">
    <!-- Menu visibility -->
    <div class="card"><div class="ch"><h3><i class="fas fa-bars" style="color:var(--pu)"></i> Sidebar Menu</h3></div>
    <div class="cb">
      <p style="font-size:12.5px;color:var(--g500);margin-bottom:14px">Toggle which menu items are visible.</p>
      ${items.map((m,i) => `<div class="cust-item">
        <i class="fas fa-grip-vertical grip"></i>
        <i class="fas ${m.icon}" style="color:var(--p);width:18px;text-align:center"></i>
        <span style="flex:1;font-size:13px">${m.label}</span>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--g500);cursor:pointer">
          <input type="checkbox" ${m.visible?'checked':''} onchange="${CU.role==='admin'?`adminMenuItems`:`staffMenuItems`}[${i}].visible=this.checked">Show
        </label>
      </div>`).join('')}
      <button class="btn btn-pu btn-sm" style="margin-top:8px" onclick="applyMenuChanges()"><i class="fas fa-check"></i> Apply</button>
    </div></div>
    <!-- Dashboard stats -->
    <div class="card"><div class="ch"><h3><i class="fas fa-tachometer-alt" style="color:var(--p)"></i> Dashboard Stats Cards</h3></div>
    <div class="cb">
      <p style="font-size:12.5px;color:var(--g500);margin-bottom:14px">Choose which stat cards to display on the dashboard.</p>
      ${dashStats.map((s,i)=>`<div class="cust-item">
        <i class="fas ${s.icon}" style="color:var(--p);width:18px;text-align:center"></i>
        <span style="flex:1;font-size:13px">${s.label}</span>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--g500);cursor:pointer">
          <input type="checkbox" ${!s.hidden?'checked':''} onchange="dashStats[${i}].hidden=!this.checked">Show
        </label>
      </div>`).join('')}
      <button class="btn btn-p btn-sm" style="margin-top:8px" onclick="applyDashStats()"><i class="fas fa-check"></i> Apply</button>
    </div></div>
  </div>
  <!-- Add New Page -->
  <div class="card" style="margin-top:4px"><div class="ch"><h3><i class="fas fa-plus-circle" style="color:var(--gn)"></i> Add New Page</h3></div>
  <div class="cb">
    <p style="font-size:12.5px;color:var(--g500);margin-bottom:16px">Create custom content pages that appear in the sidebar menu.</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;margin-bottom:16px">
      <div class="fg2"><label>Page Name</label><input type="text" class="fi" id="cpName" placeholder="e.g. My Report"></div>
      <div class="fg2"><label>Icon (FontAwesome)</label><input type="text" class="fi" id="cpIcon" placeholder="fa-file" value="fa-file"></div>
      <button class="btn btn-g btn-sm" style="margin-top:22px" onclick="addCustomPage()"><i class="fas fa-plus"></i> Add Page</button>
    </div>
    ${customPages.length ? `<div style="display:flex;flex-wrap:wrap;gap:8px">${customPages.map(cp=>`
      <div style="display:flex;align-items:center;gap:8px;background:var(--g50);border:1px solid var(--g200);border-radius:var(--r);padding:8px 12px">
        <i class="fas ${cp.icon||'fa-file'}" style="color:var(--p)"></i>
        <span style="font-size:13px">${cp.label}</span>
        <button class="btn btn-p btn-xs" onclick="goCustomPage('${cp.id}')"><i class="fas fa-external-link-alt"></i></button>
        <button class="btn btn-d btn-xs" onclick="deleteCustomPage('${cp.id}')"><i class="fas fa-trash"></i></button>
      </div>`).join('')}</div>` : '<p style="font-size:13px;color:var(--g400)">No custom pages yet.</p>'}
    <!-- Google Sheet Viewer -->
    <div style="margin-top:18px;padding-top:18px;border-top:1px solid var(--g200)">
      <h4 style="font-size:13px;font-weight:600;color:var(--g700);margin-bottom:10px"><i class="fas fa-table" style="color:var(--gn)"></i> Add Google Sheet Viewer</h4>
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end">
        <div class="fg2" style="min-width:180px"><label>Sheet Name</label><input type="text" class="fi" id="shN" placeholder="e.g. Budget 2568"></div>
        <div class="fg2" style="min-width:220px"><label>Google Sheet URL</label><input type="text" class="fi" id="shU" placeholder="Paste any Google Sheets link..."></div>
        <button class="btn btn-g btn-sm" style="margin-top:22px" onclick="addSheetFromCustomize()"><i class="fas fa-plus"></i> Add Sheet</button>
      </div>
      <div class="sh-info" style="margin-top:10px;font-size:11.5px">
        Supported: Edit links, Pub CSV links. Sheet must be shared publicly (File → Publish to web → CSV).
      </div>
    </div>
  </div></div>`;
  setTimeout(() => { const g=document.getElementById('custGrid'); if(g&&window.innerWidth<700) g.style.gridTemplateColumns='1fr'; }, 50);
}
function applyMenuChanges() { buildNav(); Swal.fire({icon:'success',title:'Menu updated',toast:true,position:'top-end',showConfirmButton:false,timer:1800}); }
function applyDashStats() { dashStats=dashStats.filter(s=>!s.hidden); Swal.fire({icon:'success',title:'Stats updated. Reload Dashboard.',toast:true,position:'top-end',showConfirmButton:false,timer:2000}); }
let cpNid = 1;
function addCustomPage() {
  const name=document.getElementById('cpName')?.value.trim(),icon=document.getElementById('cpIcon')?.value.trim()||'fa-file';
  if(!name){Swal.fire({icon:'warning',title:'Please enter a page name'});return;}
  const id=`cp${cpNid++}`;
  customPages.push({id, label:name, icon, content:''});
  buildNav();
  const el=document.getElementById('pg-customize');if(el) renderCustomize(el);
  Swal.fire({icon:'success',title:`Page "${name}" added!`,toast:true,position:'top-end',showConfirmButton:false,timer:2000});
}
function deleteCustomPage(id) {
  customPages=customPages.filter(x=>x.id!==id);
  buildNav(); goPage(CU.role==='admin'?'dash':'sdash');
}
function saveCustomPageContent(id, html) { const cp=customPages.find(x=>x.id===id); if(cp) cp.content=html; }
function addSheetFromCustomize() {
  const name=document.getElementById('shN')?.value.trim(),rawUrl=document.getElementById('shU')?.value.trim();
  if(!name||!rawUrl){Swal.fire({icon:'warning',title:'Please enter name and URL'});return;}
  const csvUrl=normSheetUrl(rawUrl); const id=shNid++;
  sheetPages.push({id,name,url:csvUrl,rawUrl,data:null,loading:true,error:null,lastFetch:null});
  buildNav(); fetchSheet(id);
  setTimeout(()=>goSheetPage(id),200);
}

// ─────────────────────────────────────
// GOOGLE SHEETS VIEWER
// ─────────────────────────────────────
function addSheetConfirm() {
  const name=document.getElementById('shN').value.trim(),rawUrl=document.getElementById('shU').value.trim();
  if(!name||!rawUrl){Swal.fire({icon:'warning',title:'Please enter name and URL'});return;}
  const csvUrl=normSheetUrl(rawUrl); const id=shNid++;
  sheetPages.push({id,name,url:csvUrl,rawUrl,data:null,loading:true,error:null,lastFetch:null});
  closeMo('moSheet'); buildNav(); fetchSheet(id);
  setTimeout(()=>goSheetPage(id),100);
}
function normSheetUrl(url) {
  if (url.includes('output=csv') || url.includes('format=csv')) return url;
  const m = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (m) { const gidM=url.match(/[#&?]gid=(\d+)/); return `https://docs.google.com/spreadsheets/d/${m[1]}/pub?output=csv${gidM?'&gid='+gidM[1]:''}`; }
  return url;
}
function fetchSheet(id) {
  const s = sheetPages.find(x => x.id === id); if (!s) return;
  s.loading = true; s.error = null;
  const ctrl = new AbortController(); setTimeout(()=>ctrl.abort(), 12000);
  fetch(s.url, {signal:ctrl.signal})
    .then(r => { if(!r.ok) throw new Error('HTTP '+r.status); return r.text(); })
    .then(csv => { s.data=csvParseSheet(csv); s.loading=false; s.lastFetch=Date.now(); updateSheetDisplay(id); })
    .catch(err => { s.loading=false; s.error=err.name==='AbortError'?'Request timed out.':'Load failed: '+err.message+'. Sheet must be published.'; updateSheetDisplay(id); });
}
function updateSheetDisplay(id) {
  const el = document.getElementById('shpg-'+id);
  if (el && el.classList.contains('active')) { const s=sheetPages.find(x=>x.id===id); if(s) renderSheetPage(s,el); }
}
function renderSheetPage(s, el) {
  const last = s.lastFetch ? new Date(s.lastFetch).toLocaleTimeString() : '—';
  el.innerHTML = `<div class="card"><div class="ch">
    <h3><i class="fas fa-table" style="color:var(--gn)"></i> ${s.name}</h3>
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <span style="font-size:11px;color:var(--g400)">Updated: <strong id="shTime-${s.id}">${last}</strong></span>
      <button class="btn btn-g btn-sm" onclick="refreshSh(${s.id})"><i class="fas fa-sync"></i> Refresh</button>
      <button class="btn btn-d btn-sm" onclick="rmSheet(${s.id})"><i class="fas fa-trash"></i> Remove</button>
    </div>
  </div>
  <div class="cb">
    <div class="sh-info"><i class="fas fa-link" style="color:var(--cy)"></i> <strong>Source:</strong> ${s.rawUrl||s.url}</div>
    <div id="shdata-${s.id}">${buildSheetData(s)}</div>
  </div></div>`;
}
function buildSheetData(s) {
  if (s.loading) return `<div style="text-align:center;padding:32px;color:var(--g400)"><div class="spin" style="display:inline-block;width:28px;height:28px;border-width:3px;margin-bottom:12px"></div><p>Loading...</p></div>`;
  if (s.error) return `<div class="empty"><i class="fas fa-exclamation-triangle" style="color:var(--rd)"></i><p style="color:var(--rd)">${s.error}</p></div>`;
  if (!s.data || !s.data.length) return `<div class="empty"><i class="fas fa-table"></i><p>No data</p></div>`;
  return `<div class="sh-tbl-wrap"><table style="min-width:auto"><thead><tr>${s.data[0].map(h=>`<th>${h||'-'}</th>`).join('')}</tr></thead><tbody>${s.data.slice(1).map(row=>`<tr>${row.map(c=>`<td>${c||''}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div style="font-size:11px;color:var(--g400);margin-top:8px">${s.data.length-1} rows · ${s.data[0]?.length||0} cols</div>`;
}
function refreshSh(id) { const s=sheetPages.find(x=>x.id===id); if(!s) return; s.loading=true; s.data=null; const da=document.getElementById('shdata-'+id); if(da) da.innerHTML=buildSheetData(s); fetchSheet(id); }
function rmSheet(id) {
  Swal.fire({title:'Remove Sheet?',icon:'warning',showCancelButton:true,confirmButtonText:'Remove',cancelButtonText:'Cancel',confirmButtonColor:'var(--rd)'})
  .then(r => { if(r.isConfirmed) { sheetPages=sheetPages.filter(x=>x.id!==id); const old=document.getElementById('shpg-'+id); if(old)old.remove(); buildNav(); goPage(CU.role==='admin'?'dash':'sdash'); } });
}
function csvParseSheet(text) {
  const rows = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const cells=[]; let c='',q=false;
    for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(q&&line[i+1]==='"'){c+='"';i++;}else q=!q;}else if(ch===','&&!q){cells.push(c.trim());c='';}else c+=ch;}
    cells.push(c.trim()); rows.push(cells);
  }
  return rows.filter(r => r.some(c => c));
}

// ─────────────────────────────────────
// FILE DRAG & DROP
// ─────────────────────────────────────
function setupDropZone() {
  const dzEl = document.getElementById('dz');
  const dzIn = document.getElementById('dzIn');
  if (!dzEl || !dzIn) return;
  dzEl.addEventListener('click', () => dzIn.click());
  dzEl.addEventListener('dragover', e => { e.preventDefault(); dzEl.classList.add('over'); });
  dzEl.addEventListener('dragleave', () => dzEl.classList.remove('over'));
  dzEl.addEventListener('drop', e => { e.preventDefault(); dzEl.classList.remove('over'); addFiles(e.dataTransfer.files); });
  dzIn.addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
}
function addFiles(files) {
  for (const f of files) {
    if (!selFiles.find(x => x.name === f.name)) {
      const blobUrl = URL.createObjectURL(f);
      selFiles.push({name:f.name, type:gType(f.name), size:f.size, url:blobUrl, fileObj:f, existing:false});
    }
  }
  renderFL();
}
function renderFL() {
  const el = document.getElementById('fList'); if (!el) return;
  el.innerHTML = selFiles.map((f, i) => `<div class="fi2">
    ${ficon(f.type)}
    <span class="fn">${f.name}</span>
    <span class="fz">${f.size > 0 ? fmtB(f.size) : (f.existing ? '✓ saved' : '')}</span>
    ${(f.type==='pdf'||f.name.toLowerCase().endsWith('.pdf')) ? `<button onclick="viewFile('${f.name}','${encodeURIComponent(f.url||'')}','pdf')" style="background:none;border:none;color:var(--p);cursor:pointer;font-size:11px;padding:2px 7px;border-radius:4px;border:1px solid var(--p)"><i class="fas fa-eye"></i></button>` : ''}
    <button class="fdel" onclick="rmFile(${i})"><i class="fas fa-times"></i></button>
  </div>`).join('');
}
function rmFile(i) { if(selFiles[i]?.url?.startsWith('blob:')) URL.revokeObjectURL(selFiles[i].url); selFiles.splice(i,1); renderFL(); }

// ─────────────────────────────────────
// HELPERS
// ─────────────────────────────────────
function sbadge(st) { const s=SM[st]||SM.head; return `<span class="badge ${s.cls}"><i class="fas ${s.icon}"></i> ${s.label}</span>`; }
function ficon(t) {
  const m = {pdf:'<i class="fas fa-file-pdf" style="color:#D32F2F;font-size:20px"></i>',doc:'<i class="fas fa-file-word" style="color:#1565C0;font-size:20px"></i>',docx:'<i class="fas fa-file-word" style="color:#1565C0;font-size:20px"></i>',xls:'<i class="fas fa-file-excel" style="color:#2E7D32;font-size:20px"></i>',xlsx:'<i class="fas fa-file-excel" style="color:#2E7D32;font-size:20px"></i>',ppt:'<i class="fas fa-file-powerpoint" style="color:#F57C00;font-size:20px"></i>',pptx:'<i class="fas fa-file-powerpoint" style="color:#F57C00;font-size:20px"></i>',img:'<i class="fas fa-image" style="color:#0288D1;font-size:20px"></i>',jpg:'<i class="fas fa-image" style="color:#0288D1;font-size:20px"></i>',png:'<i class="fas fa-image" style="color:#0288D1;font-size:20px"></i>',zip:'<i class="fas fa-file-archive" style="color:#795548;font-size:20px"></i>'};
  return m[(t||'').toLowerCase()] || '<i class="fas fa-file" style="color:#94A3B8;font-size:20px"></i>';
}
function gType(n) { const e=(n||'').split('.').pop().toLowerCase(); return ['jpg','jpeg','png','gif','webp','bmp'].includes(e)?'img':e; }
function fmtB(b) { if(!b)return''; const k=1024; const s=['B','KB','MB','GB']; const i=Math.floor(Math.log(b)/Math.log(k)); return (b/Math.pow(k,i)).toFixed(1)+' '+s[i]; }
function toFY(d) { if(!d)return'2568'; return String(parseInt(d.split('-')[0])+543); }
function openMo(id) { document.getElementById(id).classList.add('open'); }
function closeMo(id) { document.getElementById(id).classList.remove('open'); if(id==='moPDF') setTimeout(()=>{const f=document.getElementById('pdfFrame');if(f)f.src='about:blank';},300); }
function showSpin(msg='Loading...') { document.getElementById('spinOv').style.display='flex'; document.getElementById('spinTx').textContent=msg; }
function setSpinTx(t) { document.getElementById('spinTx').textContent=t; }
function hideSpin() { document.getElementById('spinOv').style.display='none'; }
function fixDashGrid() { const g=document.getElementById('dGrid'); if(g) g.style.gridTemplateColumns=window.innerWidth<700?'1fr':'1fr 1fr'; }
function toggleSb() { const s=document.getElementById('sb'); if(window.innerWidth<=768){s.classList.toggle('mob');if(s.classList.contains('mob'))mobOv.style.display='block';else mobOv.style.display='none';}else{s.classList.toggle('collapsed');document.getElementById('mainW').classList.toggle('exp');} }
function closeMobSb() { document.getElementById('sb').classList.remove('mob'); mobOv.style.display='none'; }
window.addEventListener('resize', fixDashGrid);

// Mobile overlay
const mobOv = document.createElement('div');
mobOv.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:99;display:none';
mobOv.addEventListener('click', closeMobSb);
document.body.appendChild(mobOv);

// Close modals on overlay click
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.mo').forEach(o => o.addEventListener('click', e => { if(e.target===o) closeMo(o.id); }));
  setupDropZone();
});
