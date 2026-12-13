/* «Что говорить» и передача готового клиента Сергею в Telegram */
const DEAL_TG='DavydoV_Sss';

function openSay(){
  $('panel').innerHTML=`<div class="p-head"><h2>Что говорить</h2><button type="button" data-p="close">Закрыть</button></div>
    <ol class="how">${SAY_HOW.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
    ${SAY.map((b,k)=>`<details ${k?'':'open'}><summary>${esc(b.t)}</summary>${b.i.map(([a,x])=>`<div class="say"><b>${esc(a)}</b><p>${esc(x)}</p></div>`).join('')}</details>`).join('')}`;
  $('panel').showModal(); $('panel').scrollTop=0;
}

const dealDay=()=>new Date().toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'});
function toTelegram(text,hint){
  copyText(text);                                   // запасной вариант: текст уже в буфере
  window.open('https://t.me/'+DEAL_TG+'?text='+encodeURIComponent(text),'_blank');
  toast(hint+' Если чат пустой, вставь текст: он скопирован',6000);
}

/* компания из базы: чат с Сергеем, данные вписаны, агент дописывает три строки и отправляет */
function openDeal(id){
  const it=items.find(x=>x.id===id); if(!it)return;
  const phone=fmt(it.phones[st(id).p||0]||'');
  const text=['Клиент готов: '+it.name,'Телефон: '+phone,'Ссылка: '+(it.site||''),'Агент: '+getOwner(),
    '','Имя клиента: ','Что нужно: ','Когда связаться: '].join('\n');
  own(it);
  const s=st(id),line='Передан Сергею '+dealDay();
  if(!String(s.n||'').includes(line))s.n=(s.n?s.n.replace(/\s+$/,'')+'\n':'')+line;
  s.s='interest'; s.ts=Date.now(); saveState();
  queuePush(id,{result:STATUS.interest.t,note:s.n});
  render(true);
  toTelegram(text,'Допиши три строки и отправь.');
}

/* свой клиент: те же строки, но пишутся здесь, чтобы попали в таблицу */
const OWN_F=[['company','Компания'],['phone','Телефон','tel'],['link','Ссылка на карты или сайт','url'],['person','Имя клиента'],['need','Что нужно'],['when','Когда связаться']];
function openOwn(){
  if(!getOwner()){askOwner();if(!getOwner())return}
  $('panel').innerHTML=`<form id="deal" novalidate><div class="p-head"><h2>Свой клиент готов</h2><button type="button" data-p="close">Закрыть</button></div>
    ${OWN_F.map(([n,l,t])=>`<label>${l}<input name="${n}" type="${t||'text'}" autocomplete="off"></label>${n==='phone'?'<p class="d-err" id="dealErr" role="alert"></p>':''}`).join('')}
    <button class="send" type="submit">Сохранить и открыть Telegram</button></form>`;
  ownBusy={}; $('panel').showModal(); $('panel').scrollTop=0;
}
/* телефон вписан полностью — спрашиваем таблицу, не ведёт ли его другой агент */
let ownBusy={};
const busyText=p=>'Этого клиента уже ведёт '+ownBusy[p];
$('panel').addEventListener('input',e=>{
  if(e.target.name!=='phone')return;
  $('dealErr').textContent='';
  const p=digits(e.target.value);
  if(p.length!==11||isAdmin())return;
  jsonp('phone='+p+'&owner='+encodeURIComponent(getOwner()),d=>{
    if(!d||!d.busy)return;
    ownBusy[p]=d.busy;
    const f=$('deal'); if(f&&digits(f.elements.phone.value)===p)$('dealErr').textContent=busyText(p);
  });
});
$('panel').addEventListener('submit',e=>{
  e.preventDefault();
  const v={}; OWN_F.forEach(([n])=>v[n]=e.target.elements[n].value.trim());
  const miss=!v.company?'Впиши компанию':digits(v.phone).length!==11?'Проверь телефон':ownBusy[digits(v.phone)]?busyText(digits(v.phone)):'';
  if(miss){$('dealErr').textContent=miss;return}
  const url=v.link&&!/^https?:\/\//i.test(v.link)?'https://'+v.link:v.link;
  const rest=[['Имя клиента',v.person],['Что нужно',v.need],['Когда связаться',v.when]].filter(x=>x[1]).map(x=>x.join(': '));
  queueAdd({name:v.company,phones:fmt(v.phone),url,owner:getOwner(),note:['Передан Сергею '+dealDay(),...rest].join('\n')});
  $('panel').close();
  toTelegram(['Клиент готов: '+v.company,'Телефон: '+fmt(v.phone),url&&'Ссылка: '+url,'Агент: '+getOwner(),...rest].filter(Boolean).join('\n'),'Нажми «Отправить».');
});

$('panel').addEventListener('click',e=>{ if(e.target.closest('[data-p="close"]'))$('panel').close() });
$('tools').addEventListener('click',e=>{
  const b=e.target.closest('[data-t]'); if(!b)return;
  b.dataset.t==='say'?openSay():openOwn();
});
