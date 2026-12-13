/* Панели: «Что говорить» и «Клиент готов» (готовое сообщение Сергею в Telegram) */
const DEAL_TG='DavydoV_Sss';
const DEAL_WHAT=['Сайт-визитка, 30 000 ₽','Сайт под ключ, 80 000 ₽','Сайт максимум, до 100 000 ₽','Видео или сторис','Яндекс Карты','Презентация','Приложение'];

function openSay(){
  $('panel').innerHTML=`<div class="p-head"><h2>Что говорить</h2><button type="button" data-p="close">Закрыть</button></div>
    <ol class="how">${SAY_HOW.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
    ${SAY.map((b,k)=>`<details ${k?'':'open'}><summary>${esc(b.t)}</summary>${b.i.map(([a,x])=>`<div class="say"><b>${esc(a)}</b><p>${esc(x)}</p></div>`).join('')}</details>`).join('')}`;
  $('panel').showModal(); $('panel').scrollTop=0;
}

/* id — компания из базы; без id — клиент, которого агент нашёл сам */
let dealId=null;
function openDeal(id){
  if(!getOwner()){askOwner();if(!getOwner())return}
  dealId=id||null;
  const it=id&&items.find(x=>x.id===id);
  const s=it?st(id):{};
  const phone=it?fmt(it.phones[s.p||0]||''):'';
  const f=(n,l,v,h,type)=>`<label>${l}<input name="${n}" type="${type||'text'}" value="${esc(v||'')}" placeholder="${esc(h||'')}" autocomplete="off"></label>`;
  $('panel').innerHTML=`<form id="deal" novalidate><div class="p-head"><h2>Клиент готов</h2><button type="button" data-p="close">Закрыть</button></div>
    ${it?`<p class="d-name">${esc(it.name)}</p>`:f('company','Компания','','Название')}
    <fieldset><legend>Что нужно</legend>${DEAL_WHAT.map(w=>`<label class="opt"><input type="checkbox" name="what" value="${esc(w)}"><span>${esc(w)}</span></label>`).join('')}</fieldset>
    ${f('person','Как зовут клиента','','Имя')}
    ${f('phone','Телефон',phone,'+7','tel')}
    ${it?'':f('link','Ссылка на карты или сайт','','https://','url')}
    ${f('when','Когда связаться','','Например, сегодня после 15')}
    <label>Что важно знать<textarea name="more" rows="3" placeholder="Что хочет, что понравилось, к какой дате"></textarea></label>
    <p class="d-err" id="dealErr" role="alert"></p>
    <button class="send" type="submit">Отправить в Telegram</button>
    <p class="d-hint">Откроется чат со мной, сообщение уже будет готово. Фото и логотип клиента отправь следом.</p></form>`;
  $('panel').showModal(); $('panel').scrollTop=0;
}

function dealText(d){
  return ['Клиент готов: '+d.company,'Нужно: '+d.what.join('; '),d.person&&'Имя: '+d.person,'Телефон: '+d.phone,
    d.link&&'Ссылка: '+d.link,d.when&&'Связаться: '+d.when,d.more&&'Важно: '+d.more,'Агент: '+getOwner()].filter(Boolean).join('\n');
}

function sendDeal(form){
  const v=n=>String((form.elements[n]||{}).value||'').trim();
  const it=dealId&&items.find(x=>x.id===dealId);
  const d={company:it?it.name:v('company'),what:[...form.querySelectorAll('[name=what]:checked')].map(x=>x.value),
    person:v('person'),phone:v('phone'),link:it?it.site:v('link'),when:v('when'),more:v('more')};
  const miss=!d.company?'Впиши название компании':!d.what.length?'Отметь, что нужно клиенту':digits(d.phone).length<11?'Проверь телефон':'';
  if(miss){$('dealErr').textContent=miss;return}
  const text=dealText(d);
  if(it){
    own(it);
    const s=st(it.id),line='Передан Сергею '+new Date().toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'})+': '+d.what.join('; ');
    if(!String(s.n||'').includes(line))s.n=(s.n?s.n.replace(/\s+$/,'')+'\n':'')+line;
    s.s='interest'; s.ts=s.d=Date.now(); saveState();
    queuePush(it.id,{result:STATUS.interest.t,note:s.n});
  }
  copyText(text);                                   // запасной вариант: текст уже в буфере
  window.open('https://t.me/'+DEAL_TG+'?text='+encodeURIComponent(text),'_blank');
  $('panel').close(); render(true);
  toast('Если чат пустой, вставь текст: он скопирован',5000);
}

$('panel').addEventListener('click',e=>{ if(e.target.closest('[data-p="close"]'))$('panel').close() });
$('panel').addEventListener('submit',e=>{ e.preventDefault(); sendDeal(e.target) });
$('tools').addEventListener('click',e=>{
  const b=e.target.closest('[data-t]'); if(!b)return;
  b.dataset.t==='say'?openSay():openDeal();
});
