/* Запись в Google Таблицу.
   Очередь лежит в localStorage и удаляется только после ответа таблицы «ok»:
   закрыли сайт или пропала связь — изменение уйдёт при следующем открытии. */
const LS_OUT='krasota_outbox_v1';
const RETRY_MS=15000;
const outbox=new Map((()=>{try{return JSON.parse(localStorage.getItem(LS_OUT))||[]}catch(e){return []}})());
let outTimer=null, flushing=null, syncFail=false;

const outId=(key,sheet)=>sheet+'|'+key;
const pendingOf=key=>(outbox.get(outId(key,theme))||{}).patch||{};
function saveOutbox(){ try{localStorage.setItem(LS_OUT,JSON.stringify([...outbox]))}catch(e){} showSync(); }

function queuePush(key,patch){
  const id=outId(key,theme),cur=outbox.get(id)||{key,sheet:theme,v:0,patch:{}};
  for(const f in patch)if(patch[f]!==undefined)cur.patch[f]=patch[f];
  cur.v++;
  outbox.set(id,cur); saveOutbox();
  clearTimeout(outTimer);
  outTimer=setTimeout(flushOutbox,900);
}

/* клиент, которого агент нашёл сам: новая строка на вкладке «Свои клиенты» */
const OWN_SHEET='Свои клиенты';
function queueAdd(add){
  const key='client-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);   // ключ один на все повторы — дублей не будет
  outbox.set(outId(key,OWN_SHEET),{key,sheet:OWN_SHEET,v:1,patch:{add}});
  saveOutbox(); flushOutbox();
}

/* таблица превращает «15.12» в дату, а «=…» в формулу: апостроф оставляет текст текстом */
const asText=v=>/^[=+\-\d]/.test(v||'')?"'"+v:v;
function postRow(key,sheet,patch){
  const body=JSON.stringify({key,sheet:sheet===THEME_MAIN?undefined:sheet,
    result:patch.result,note:asText(patch.note),owner:patch.owner,add:patch.add});  // undefined — колонку не трогаем, '' — очистить
  return fetch(API_URL,{method:'POST',keepalive:true,body:new Blob([body],{type:'text/plain;charset=UTF-8'})});
}

function flushOutbox(){
  if(flushing)return flushing;
  clearTimeout(outTimer);
  if(!outbox.size)return Promise.resolve();
  return flushing=(async()=>{
    let bad=false;
    for(const [id,e] of [...outbox]){
      const v=e.v;
      try{
        const ans=await (await postRow(e.key,e.sheet,e.patch)).json();
        if(!ans.ok)throw new Error(ans.error||'нет подтверждения');
        if(e.sheet===theme&&state[e.key])state[e.key].ok=Date.now();
        if(e.v===v)outbox.delete(id);            // пока отправляли, могли дописать заметку — тогда отправим ещё раз
      }catch(err){bad=true;console.warn('[sync] не сохранено, повторю:',e.key,err)}
    }
    syncFail=bad; saveState(); saveOutbox(); flushing=null;
    if(outbox.size)outTimer=setTimeout(flushOutbox,bad?RETRY_MS:300);
  })();
}

function showSync(){
  const el=$('sync'); if(!el)return;
  const n=outbox.size;
  el.className='sync'+(n?(syncFail?' bad':' wait'):'');
  el.textContent=!n?'Всё сохранено в таблице':syncFail?`Не сохранено: ${n}. Отправлю, когда будет связь`:'Сохраняю…';
}
showSync();

addEventListener('online',()=>flushOutbox());
/* уходят со страницы: отправляем сразу всё, очередь остаётся до подтверждения */
addEventListener('pagehide',()=>{ for(const e of outbox.values())postRow(e.key,e.sheet,e.patch).catch(()=>{}) });
