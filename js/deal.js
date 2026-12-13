/* «Что говорить» и передача готового клиента Сергею в Telegram */
const DEAL_TG='DavydoV_Sss';

function openSay(){
  $('panel').innerHTML=`<div class="p-head"><h2>Что говорить</h2><button type="button" data-p="close">Закрыть</button></div>
    <ol class="how">${SAY_HOW.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
    ${SAY.map((b,k)=>`<details ${k?'':'open'}><summary>${esc(b.t)}</summary>${b.i.map(([a,x])=>`<div class="say"><b>${esc(a)}</b><p>${esc(x)}</p></div>`).join('')}</details>`).join('')}`;
  $('panel').showModal(); $('panel').scrollTop=0;
}

/* Кнопка открывает Telegram: чат с Сергеем, данные компании уже вписаны.
   Агент дописывает три строки и отправляет сам. Без id — клиент не из базы. */
function openDeal(id){
  if(!getOwner()){askOwner();if(!getOwner())return}
  const it=id&&items.find(x=>x.id===id);
  const phone=it?fmt(it.phones[st(id).p||0]||''):'';
  const text=['Клиент готов: '+(it?it.name:''),'Телефон: '+phone,'Ссылка: '+(it?it.site||'':''),'Агент: '+getOwner(),
    '','Имя клиента: ','Что нужно: ','Когда связаться: '].join('\n');
  if(it){
    own(it);
    const s=st(id),line='Передан Сергею '+new Date().toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'});
    if(!String(s.n||'').includes(line))s.n=(s.n?s.n.replace(/\s+$/,'')+'\n':'')+line;
    s.s='interest'; s.ts=s.d=Date.now(); saveState();
    queuePush(id,{result:STATUS.interest.t,note:s.n});
  }
  copyText(text);                                   // запасной вариант: текст уже в буфере
  window.open('https://t.me/'+DEAL_TG+'?text='+encodeURIComponent(text),'_blank');
  render(true);
  toast('Допиши три строки и отправь. Если чат пустой, вставь текст: он скопирован',6000);
}

$('panel').addEventListener('click',e=>{ if(e.target.closest('[data-p="close"]'))$('panel').close() });
$('tools').addEventListener('click',e=>{
  const b=e.target.closest('[data-t]'); if(!b)return;
  b.dataset.t==='say'?openSay():openDeal();
});
