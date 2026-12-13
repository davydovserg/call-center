/* Работа командой: каждая компания закреплена за одним человеком.
   Владелец строки — колонка «кто занимается». Таблица главнее локальных данных. */
const ADMINS=['сергей'];          // видят всю базу и всех агентов, могут менять чужое
const TAKE_N=20;                  // сколько компаний берём за раз
const TAKE_WHEN_LEFT=5;           // новую порцию можно взять, когда своих осталось не больше
const OWN_WAIT=2*60*1000;         // сколько ждём, пока таблица подтвердит закрепление

const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const isAdmin=()=>ADMINS.includes(norm(getOwner()));
const isMine=it=>!!it.owner&&norm(it.owner)===norm(getOwner());
const touched=it=>{const s=state[it.id]||{};return !!(s.s||s.n)};
const isFree=it=>!it.owner&&!touched(it);
const canWork=it=>isAdmin()||isMine(it)||isFree(it);
const holder=it=>it.owner||'студия';       // есть история, но нет имени — не раздаём агентам

/* что показываем: mine — мои, all — вся база, o:имя — один агент (для админа) */
let scope=null;
const curScope=()=>scope||(isAdmin()?'all':'mine');
function inScope(it){
  const sc=curScope();
  if(sc==='mine')return isMine(it);
  if(sc.startsWith('o:'))return norm(it.owner)===sc.slice(2);
  return true;
}

/* закрепить за собой при первом действии с компанией */
function own(it){
  if(it.owner||!getOwner())return;
  if(!isAdmin()&&!isFree(it))return;
  it.owner=getOwner();
  st(it.id).own={n:it.owner,t:Date.now()};
  saveState(); saveItemsCache();
  queuePush(it.id,{owner:it.owner});
}
function release(it){
  it.owner='';
  const s=st(it.id); delete s.own;
  saveState(); saveItemsCache();
  queuePush(it.id,{owner:''});
  toast('Вернули в общую базу');
  render(true);
}
/* владелец при сборке списка: таблица главнее, свежее закрепление ждёт подтверждения */
function ownerFrom(sheetOwner,local){
  if(sheetOwner)return sheetOwner;
  return local.own&&Date.now()-local.own.t<OWN_WAIT?local.own.n:'';
}

const sheetParam=()=>isBeautyTheme()?'':'sheet='+encodeURIComponent(theme);
const fetchRows=()=>new Promise(res=>jsonp(sheetParam(),d=>res(Array.isArray(d)?d:null),20000));

/* взять порцию: свежая таблица → свободные → запись → проверка по таблице */
let taking=false;
async function takeBatch(){
  if(taking)return;
  if(!getOwner()){askOwner();if(!getOwner())return}
  const left=items.filter(it=>isMine(it)&&!statusOf(it)&&it.phones.length).length;
  if(left>TAKE_WHEN_LEFT){toast('Сначала пройди свои: осталось '+left,3000);return}
  const me=getOwner(),sheet=isBeautyTheme()?undefined:theme;
  taking=true; renderTeam();
  try{
    await flushOutbox();
    let rows=await fetchRows();
    if(!rows||sheetOf()!==sheet){toast('Таблица не ответила. Попробуй ещё раз',3500);return}
    build(rows);
    const free=items.filter(it=>isFree(it)&&it.phones.length);
    if(!free.length){toast('Свободных компаний здесь нет. Выбери другую тему',3500);return}
    // случайное начало: если двое нажали одновременно, порции почти не пересекутся
    const n=Math.min(TAKE_N,free.length),from=Math.floor(Math.random()*free.length);
    const picks=Array.from({length:n},(_,i)=>free[(from+i)%free.length].id);
    const queue=[...picks];
    const worker=async()=>{
      for(let id;(id=queue.shift());){
        try{
          await fetch(API_URL,{method:'POST',mode:'no-cors',keepalive:true,
            body:new Blob([JSON.stringify({key:id,sheet,owner:me})],{type:'text/plain;charset=UTF-8'})});
        }catch(e){console.warn('claim failed',id,e)}
      }
    };
    await Promise.all([1,2,3,4,5].map(worker));
    rows=await fetchRows();
    if(!rows){toast('Записали, но таблица не ответила. Нажми «Обновить»',3500);return}
    if(sheetOf()!==sheet)return;
    scope='mine'; setFilter('left');
    build(rows);
    const got=items.filter(it=>picks.includes(it.id)&&isMine(it)).length;
    toast(got?'За тобой закреплено: '+got:'Не получилось закрепить. Попробуй ещё раз',3500);
  }finally{taking=false;renderTeam()}
}
const sheetOf=()=>isBeautyTheme()?undefined:theme;

/* полоса над списком: мои / вся база, кнопка «Взять», агенты для админа */
function renderTeam(){
  const el=$('team'); if(!el)return;
  const sc=curScope();
  const mine=items.filter(isMine),free=items.filter(it=>isFree(it)&&it.phones.length).length;
  const btn=(v,t,n)=>`<button type="button" data-scope="${esc(v)}" class="${sc===v?'on':''}">${esc(t)} <i>${n}</i></button>`;
  let h=`<div class="team-row"><div class="seg">${btn('mine','Мои',mine.length)}${btn('all','Вся база',items.length)}</div>`+
    `<button type="button" class="take" id="takeBtn" ${taking?'disabled':''}>${taking?'Закрепляю…':'Взять '+TAKE_N}</button></div>`+
    `<p class="team-sub">Свободно: ${free}</p>`;
  if(isAdmin()){
    const by=new Map();
    items.forEach(it=>{
      if(!it.owner||isMine(it))return;
      const k=norm(it.owner),a=by.get(k)||{n:it.owner,all:0,done:0,hot:0},s=statusOf(it);
      a.all++; if(s)a.done++; if(s==='interest')a.hot++;
      by.set(k,a);
    });
    if(by.size)h+='<div class="agents">'+[...by].map(([k,a])=>
      `<button type="button" data-scope="${esc('o:'+k)}" class="${sc==='o:'+k?'on':''}"><b>${esc(a.n)}</b><span>взято ${a.all}, отмечено ${a.done}, интерес ${a.hot}</span></button>`).join('')+'</div>';
  }
  el.innerHTML=h;
}
$('team').addEventListener('click',e=>{
  if(e.target.closest('#takeBtn')){takeBatch();return}
  const b=e.target.closest('[data-scope]'); if(!b)return;
  scope=b.dataset.scope; render();
});
