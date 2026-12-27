const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const D={acc:[],cat:[],tx:[],sheet:[]};
const S={page:'home',acc:'',type:'out',month:today().slice(0,7),sheet:'',mode:'m',year:today().slice(0,4)};
const ICONS={Pénzügyek:'🏦 💵 👛 💳 💰 🐷 📈',Közlekedés:'🚗 ⛽ 🚌 🚆 ✈️ 🅿️ 🚲',Vásárlás:'🛒 👕 👟 🎁 📱 💻',Étel:'🧺 🍔 🍕 ☕ 🍺 🍽️',Otthon:'🏠 🔨 🛋️ 🧹 🔑',Egészség:'❤️ 💊 🦷 👓 🩺',Szépség:'💄 💇 💅',Szórakozás:'🎬 🎵 🎮 🎭 🎣',Számlák:'🧾 💡 🚰 🔥 📶 📞',Edzés:'⚽ 🏊 🏋️ 🏃',Pihenés:'⛺ 🏖️ 🏨 🧳',Oktatás:'🎓 📚 ✏️',Család:'👶 👪 🐶 🐱 🧸',Farm:'🚜 🌱 🌳',Egyéb:'❓ ⭐ 🕯️ ⛪'};
const COL=['#66ae45','#f0b00a','#f53535','#2f78d0','#da4d88','#9cb58f','#fa8838','#a788d6'];
function today(){const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
const fmt=(n,c)=>(Math.round(n*100)/100).toLocaleString('hu-HU')+' '+(c||'HUF');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const by=(k,id)=>D[k].find(x=>x.id===id);
let db,root;
const save=(k,o)=>{o.id=o.id||uid();root.collection(k).doc(o.id).set(o).catch(e=>alert(e.message))};
const del=(k,id)=>root.collection(k).doc(id).delete();
// egyenleg: kezdő + nem egyéni lapos mozgások az adott napig
function moves(a,until='9999'){return D.tx.filter(t=>!t.sheet&&t.date<=until).reduce((s,t)=>{
 if(t.acc===a)s+=t.type==='in'?+t.amt:-t.amt;if(t.type==='tr'&&t.to===a)s+=+(t.amt2||t.amt);return s},0)}
const bal=(a,u)=>+a.bal+moves(a.id,u);
function sums(list){const m={};list.forEach(([c,v])=>m[c]=(m[c]||0)+v);return Object.entries(m).map(([c,v])=>fmt(v,c)).join('<br>')||fmt(0)}
const cur=t=>by('acc',t.acc)?.cur||'HUF';
const icon=o=>`<span class="i" style="background:${o?.color||'#a4b7b0'}">${o?.icon||'❓'}</span>`;
const tabs=(k,arr)=>`<div class="tabs">${arr.map(([v,n])=>`<button class="${S[k]===v?'on':''}" onclick="go({${k}:'${v}'})">${n}</button>`).join('')}</div>`;
const go=o=>{Object.assign(S,o);render()};
const row=(o,name,val,click)=>`<div class="c r" onclick="${click}">${icon(o)}<span>${esc(name)}</span><b>${val}</b></div>`;
const head=(t,v='')=>`<header>${t}<b>${v}</b></header>`;
function shift(n){const [y,m]=S.month.split('-').map(Number),d=new Date(Date.UTC(y,m-1+n,1));go({month:d.toISOString().slice(0,7)})}
const PAGES={
home(){const inc=D.acc.filter(a=>!a.excl);return head('Összesen',sums(inc.map(a=>[a.cur,bal(a)])))
 +D.acc.map(a=>row(a,a.name,fmt(bal(a),a.cur),`go({page:'list',acc:'${a.id}',sheet:''})`)).join('')
 +`<div class="c"><button class="p" onclick="editAcc()">+ Új számla</button></div>`},
accounts(){return head('Számlák')+D.acc.map(a=>row(a,a.name,'✏️',`editAcc('${a.id}')`)).join('')+`<div class="c"><button class="p" onclick="editAcc()">+ Új számla</button></div>`},
list(){const a=by('acc',S.acc);if(!a)return PAGES.home();
 const all=D.tx.filter(t=>(t.acc===a.id||t.to===a.id)&&(S.sheet?t.sheet===S.sheet:!t.sheet&&t.date.startsWith(S.month)));
 const inOf=t=>t.type==='tr'&&t.to===a.id, side=t=>inOf(t)?'in':t.type==='in'?'in':'out', val=t=>+(inOf(t)?t.amt2||t.amt:t.amt);
 const total=k=>all.filter(t=>t.type===k).reduce((s,t)=>s+ +t.amt,0), groups={};
 all.filter(t=>side(t)===S.type).forEach(t=>(groups[t.type==='tr'?'tr':t.cat]??=[]).push(t));
 return head(esc(a.name),fmt(bal(a),a.cur))+tabs('type',[['out','Kiadás'],['in','Bevétel']])
 +`<div class="c"><label>Lap<select onchange="go({sheet:this.value})"><option value="">Havi nézet</option>${D.sheet.map(s=>`<option value="${s.id}" ${s.id===S.sheet?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
 <button onclick="newSheet()">+ Egyéni lap</button> ${S.sheet?`<button onclick="delSheet()">Lap törlése</button>`:`<div class="tabs"><button onclick="shift(-1)">‹</button><b>${S.month}</b><button onclick="shift(1)">›</button></div>`}
 <div>Bevétel: ${fmt(total('in'),a.cur)}<br>Kiadás: ${fmt(total('out'),a.cur)}${S.sheet?'':`<br>Záró egyenleg: ${fmt(bal(a,S.month+'-31'),a.cur)}`}</div>
 <button class="p" onclick="editTx()">+ Tranzakció</button></div>`
 +Object.entries(groups).map(([c,l])=>{const k=c==='tr'?{icon:'🔁',name:'Átvezetés'}:by('cat',c);
  return `<details class="c"><summary class="r">${icon(k)}<span>${esc(k?.name||'Törölt kategória')}</span><b>${fmt(l.reduce((s,t)=>s+val(t),0),a.cur)}</b></summary>${l.sort((x,y)=>y.date.localeCompare(x.date)).map(t=>`<p class="r" onclick="editTx('${t.id}')"><span>#</span><span>${esc(t.label||'(nincs címke)')}<br><small>${t.date}</small></span><span>${fmt(val(t),a.cur)}</span></p>`).join('')}</details>`}).join('')},
save(){const tx=D.tx.filter(t=>!t.sheet&&t.type!=='tr');
 const keys=S.mode==='y'?[...new Set([S.year,...tx.map(t=>t.date.slice(0,4))])].sort():Array.from({length:12},(_,i)=>S.year+'-'+String(i+1).padStart(2,'0'));
 return head('Megtakarítás')+tabs('mode',[['m','Hónap'],['y','Év']])+(S.mode==='m'?`<div class="c"><label>Év<input type="number" value="${S.year}" onchange="go({year:this.value})"></label></div>`:'')
 +keys.map(k=>{const l=tx.filter(t=>t.date.startsWith(k)),f=(ty,sg=1)=>l.filter(t=>!ty||t.type===ty).map(t=>[cur(t),(ty?1:t.type==='in'?1:-1)*t.amt]);
  return `<div class="c"><b>${k}</b><br>Bevétel: ${sums(f('in'))}<br>Kiadás: ${sums(f('out'))}<br>Megtakarítás: ${sums(f())}</div>`}).join('')},
cats(){return head('Kategóriák')+tabs('type',[['out','Kiadás'],['in','Bevétel']])+D.cat.filter(c=>c.type===S.type).map(c=>row(c,c.name,'✏️',`editCat('${c.id}')`)).join('')+`<div class="c"><button class="p" onclick="editCat()">+ Új kategória</button></div>`},
set(){return head('Beállítások')+`<div class="c"><button class="p" onclick="exportCsv()">Exportálás (CSV, Excel)</button><label>Importálás (CSV)<input type="file" accept=".csv" onchange="importCsv(this.files[0])"></label><button onclick="firebase.auth().signOut()">Kijelentkezés</button></div>`}
};
function render(){$('#app').innerHTML=PAGES[S.page]();
 $('#nav').innerHTML=[['home','🏠','Kezdőlap'],['accounts','💳','Számlák'],['save','🐷','Megtakarítás'],['cats','🗂️','Kategóriák'],['set','⚙️','Beállítások']].map(([p,i,n])=>`<button class="${S.page===p?'on':''}" onclick="go({page:'${p}'})">${i}<br>${n}</button>`).join('')}
function form(html,onSave,onDel){const d=$('#dlg');d.innerHTML=`<form method="dialog">${html}<button class="p" value="ok">Mentés</button><button class="p" value="x" formnovalidate>Mégse</button>${onDel?'<button class="p" value="del" formnovalidate>Törlés</button>':''}</form>`;
 d.returnValue='';d.onclose=()=>{const v=d.returnValue;if(v==='ok')onSave(Object.fromEntries(new FormData(d.firstChild)));if(v==='del'&&confirm('Biztosan törlöd?'))onDel()};d.showModal()}
const inp=(n,l,v='',t='text',x='')=>`<label>${l}<input name="${n}" type="${t}" value="${esc(v)}" ${x}></label>`;
const sel=(n,l,opts,v)=>`<label>${l}<select name="${n}">${opts.map(([k,t])=>`<option value="${k}" ${k===v?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const look=o=>`<label>Ikon<select name="icon">${Object.entries(ICONS).map(([g,s])=>`<optgroup label="${g}">${s.split(' ').map(i=>`<option ${o.icon===i?'selected':''}>${i}</option>`).join('')}</optgroup>`).join('')}</select></label>${inp('color','Szín',o.color||COL[0],'color')}`;
function editAcc(id){const a=by('acc',id)||{cur:'HUF',icon:'🏦'};
 form(inp('name','Név',a.name,'text','required')+inp('now','Egyenleg',id?bal(a):0,'number','step="any" required')+sel('cur','Pénznem',['HUF','EUR','USD','GBP','CHF','RON','CZK','PLN'].map(c=>[c,c]),a.cur)+look(a)+inp('note','Megjegyzés',a.note)+`<label><input type="checkbox" name="excl" ${a.excl?'checked':''}> Ne számítson az összesenbe</label>`,
 v=>{const {now,...r}=v;save('acc',{...r,id:a.id,excl:!!v.excl,bal:+now-(id?moves(id):0)})},
 id&&(()=>D.tx.some(t=>t.acc===id||t.to===id)?alert('Előbb töröld a számla tranzakcióit.'):del('acc',id)))}
function editCat(id){const c=by('cat',id)||{type:S.type};
 form(inp('name','Név',c.name,'text','required')+sel('type','Típus',[['out','Kiadás'],['in','Bevétel']],c.type)+look(c),v=>save('cat',{...v,id:c.id}),id&&(()=>del('cat',id)))}
function editTx(id){const t=by('tx',id)||{type:S.type,acc:S.acc,date:S.sheet||today().startsWith(S.month)?today():S.month+'-01',sheet:S.sheet};
 const accs=D.acc.map(a=>[a.id,a.name+' ('+a.cur+')']), types=[['out','Kiadás'],['in','Bevétel']];if(!t.sheet)types.push(['tr','Átvezetés']);
 form(sel('type','Típus',types,t.type)+inp('amt','Összeg',t.amt,'number','step="any" min="0.01" required inputmode="decimal"')+sel('acc','Számla',accs,t.acc)
 +sel('to','Cél számla (csak átvezetésnél)',accs,t.to)+inp('amt2','Jóváírt összeg (ha más a pénznem)',t.amt2,'number','step="any"')
 +sel('cat','Kategória (átvezetésnél nem számít)',D.cat.map(c=>[c.id,c.icon+' '+c.name+(c.type==='in'?' (bevétel)':'')]),t.cat)
 +inp('date','Dátum',t.date,'date','required')+inp('label','Címke',t.label,'text','list="lb"')+`<datalist id="lb">${[...new Set(D.tx.map(x=>x.label).filter(Boolean))].map(l=>`<option value="${esc(l)}">`).join('')}</datalist>`+inp('note','Megjegyzés',t.note),
 v=>{if(v.type==='tr'){if(v.acc===v.to)return alert('Két különböző számlát válassz.');if(by('acc',v.acc).cur!==by('acc',v.to).cur&&!v.amt2)return alert('Add meg a jóváírt összeget.');if(by('acc',v.acc).cur===by('acc',v.to).cur)v.amt2='';v.cat=''}
  else{v.to='';v.amt2='';if(by('cat',v.cat)?.type!==v.type)return alert('A kategória típusa nem egyezik.')}
  save('tx',{...v,id:t.id,sheet:t.sheet||''})},id&&(()=>del('tx',id)))}
function newSheet(){form(inp('name','Lap neve','','text','required'),v=>{const s={name:v.name};save('sheet',s);go({sheet:s.id})})}
function delSheet(){if(confirm('Törlöd a lapot és a tételeit?')){D.tx.filter(t=>t.sheet===S.sheet).forEach(t=>del('tx',t.id));del('sheet',S.sheet);go({sheet:''})}}
const F=['kind','id','name','type','cur','bal','icon','color','excl','acc','to','amt','amt2','cat','label','note','date','sheet'];
function exportCsv(){const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const rows=Object.keys(D).flatMap(k=>D[k].map(o=>F.map(f=>q(f==='kind'?k:o[f])).join(';')));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+[F.join(';'),...rows].join('\n')],{type:'text/csv'}));a.download='hazikassza-'+today()+'.csv';a.click()}
async function importCsv(file){const s=(await file.text()).replace(/^\ufeff/,'');const sep=s.split('\n')[0].includes(';')?';':',';
 const rows=[[]];let v='',q=false;for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='"'){if(s[i+1]==='"'){v+='"';i++}else q=false}else v+=c}else if(c==='"')q=true;else if(c===sep){rows.at(-1).push(v);v=''}else if(c==='\n'){rows.at(-1).push(v);v='';rows.push([])}else if(c!=='\r')v+=c}rows.at(-1).push(v);
 const h=rows.shift();let n=0;rows.forEach(r=>{const o=Object.fromEntries(h.map((f,i)=>[f,r[i]??'']));const k=o.kind;delete o.kind;if(D[k]&&o.id){o.excl=o.excl==='true';save(k,o);n++}});alert(n+' sor importálva')}
function seed(){[['out','Egészség','❤️',2],['out','Szabadidő','👛',5],['out','Otthon','🏠',6],['out','Kávézó','🍽️',7],['out','Oktatás','🎓',3],['out','Ajándékok','🎁',4],['out','Élelmiszerek','🧺',0],['out','Előfizetések','📱',0],['out','Közlekedés','🚗',3],['out','Számlák','🧾',1],['out','Egyéb','❓',5],['in','Fizetés','💰',0],['in','Egyéb bevétel','❓',0]]
 .forEach(([type,name,icon,c],i)=>save('cat',{id:'c'+i,type,name,icon,color:COL[c]}))}
if(!firebaseConfig.apiKey)$('#app').innerHTML='<p class="c">Töltsd ki a config.js fájlt.</p>';else{
firebase.initializeApp(firebaseConfig);db=firebase.firestore();db.enablePersistence().catch(()=>{});
let subs=[];firebase.auth().onAuthStateChanged(u=>{subs.forEach(f=>f());subs=[];Object.keys(D).forEach(k=>D[k]=[]);$('#nav').innerHTML='';
 if(!u){$('#app').innerHTML=head('Házikassza')+'<div class="c"><button class="p" id="in">Belépés Google-fiókkal</button></div>';$('#in').onclick=()=>firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(e=>alert(e.message));return}
 root=db.collection('users').doc(u.uid);let seeded=false;
 subs=Object.keys(D).map(k=>root.collection(k).onSnapshot({includeMetadataChanges:k==='cat'},s=>{D[k]=s.docs.map(d=>d.data());if(k==='cat'&&s.empty&&!s.metadata.fromCache&&!seeded){seeded=true;seed()}render()},e=>alert(e.message)))})}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
