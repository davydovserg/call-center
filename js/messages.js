/* Шаблоны сообщений в мессенджеры + отметка «писали» в таблице.
   Отправка только ручная: кнопка открывает чат с готовым текстом, человек сам жмёт «Отправить». */

const MSG_EXAMPLE='https://davydovserg.github.io/studio-time-/';        // пример сайта: салон «Время красоты»
const MSG_WORKS='https://davydovserg.github.io/Portfolio-D/';           // все работы
const msgWho=()=>{const n=getOwner().split(/\s+/)[0];return n?`Это ${n}, студия Davydov AI`:'Это студия Davydov AI'};

const MSG_TPL={
  talked:{
    t:'После разговора',
    text:()=>`Здравствуйте! ${msgWho()}, мы с вами только что говорили.\n\n`+
      `Вот пример нашего сайта, салон «Время красоты»: ${MSG_EXAMPLE}\n\n`+
      `Ещё делаем рекламные видео, сторис, презентации и приложения: ${MSG_WORKS}\n\n`+
      `Сайт и код остаются у вас, подписок нет. Посмотрите, пожалуйста. Что понравится, а чего не хватает?`
  },
  noanswer:{
    t:'Не взяли трубку',
    text:n=>`Здравствуйте! ${msgWho()}. Звонили в «${n}», но не дозвонились.\n\n`+
      `Помогаем бизнесу стать заметнее: делаем сайты, рекламные видео и сторис, ведём Яндекс Карты. Вот пример сайта: ${MSG_EXAMPLE}\n\n`+
      `Когда вам удобно поговорить две минуты?`
  },
  material:{
    t:'Собрать материалы',
    text:()=>`Здравствуйте! ${msgWho()}. Сделаем первый экран сайта бесплатно, чтобы вы увидели именно свой.\n\n`+
      `Пришлите, пожалуйста:\n`+
      `1. Ссылку на вашу карточку в Яндекс Картах\n`+
      `2. Логотип, если есть\n`+
      `3. 10 фото работ или товаров и 3 фото места, лучше файлами\n`+
      `4. Что в карточке устарело?\n\n`+
      `Получится сегодня до вечера?`
  },
  price:{
    t:'Цены',
    text:()=>`Есть три варианта сайта.\n\n`+
      `30 000 ₽: информация, контакты и карта.\n`+
      `80 000 ₽: ещё обратная связь, ИИ-видео для рилс и уникальные фишки.\n`+
      `До 100 000 ₽: всё это, онлайн-оплата и вау-эффекты.\n\n`+
      `Подписок нет, сайт и код полностью ваши. Отдельно вы платите только REG.RU за домен и хостинг, они тоже ваши.\n\n`+
      `Что вам ближе?`
  }
};
const MSG_APP={wa:'WhatsApp',tg:'Telegram',max:'Max'};

/* выбранный шаблон: ручной выбор в карточке, иначе по статусу */
function tplOf(id){
  const s=state[id]||{};
  if(MSG_TPL[s.tpl])return s.tpl;
  return s.s==='noanswer'?'noanswer':s.s==='interest'?'material':'talked';
}
function msgText(it){
  const name=String(it.name||'').replace(/[«»"“”„]/g,'').trim();
  return MSG_TPL[tplOf(it.id)].text(name);
}

/* ссылка на чат: WhatsApp — с текстом; Telegram — по номеру (текст в буфер);
   MAX не открывает чат по номеру — открываем MAX, текст в буфер */
function msgHref(action,d,it){
  if(action==='wa')return 'https://wa.me/'+d+(it?'?text='+encodeURIComponent(msgText(it)):'');
  if(action==='tg')return 'https://t.me/+'+d;
  if(action==='max')return 'https://web.max.ru/';
  return '#';
}

function copyText(text){
  const legacy=()=>{
    const ta=document.createElement('textarea');
    ta.value=text;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:-1000px;opacity:0';
    document.body.appendChild(ta);ta.select();
    let ok=false;try{ok=document.execCommand('copy')}catch(e){}
    ta.remove();return ok;
  };
  if(navigator.clipboard&&window.isSecureContext){
    return navigator.clipboard.writeText(text).then(()=>true,()=>legacy());
  }
  return Promise.resolve(legacy());
}

/* последняя отметка «писали» из заметки: «WhatsApp: после разговора 16.11» */
const MSG_LOG_RE=/(WhatsApp|Telegram|Max): (после разговора|не взяли трубку|собрать материалы|цены) (\d{2}\.\d{2})/gi;
function lastMsgLog(note){
  const all=[...String(note||'').matchAll(MSG_LOG_RE)];
  return all.length?all[all.length-1][0]:'';
}

/* вызывается при клике по кнопке мессенджера (в карточке или в шторке) */
function onMessengerClick(id,action,phone){
  const it=items.find(x=>x.id===id); if(!it) return;
  own(it);
  const s=st(id);
  const text=msgText(it);

  if(action==='tg'||action==='max'){
    copyText(text).then(ok=>{
      if(!ok){toast('Не удалось скопировать текст');return}
      toast(action==='tg'
        ?'Текст скопирован, вставь его в чат Telegram'
        :'Текст скопирован. В MAX найди '+fmt(phone)+' и вставь',4500);
    });
  }else{
    toast('Открываю WhatsApp. Проверь текст и отправь');
  }

  // отметка в заметке → колонка «заметка» таблицы (существующий doPost)
  const date=new Date().toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'});
  const line=`${MSG_APP[action]}: ${MSG_TPL[tplOf(id)].t.toLowerCase()} ${date}`;
  const note=s.n||'';
  if(!note.split('\n').some(l=>l.trim()===line)){
    s.n=note?note.replace(/\s+$/,'')+'\n'+line:line;
  }
  s.ts=s.d=Date.now(); saveState();
  queuePush(id,{result:s.s?STATUS[s.s].t:'',note:s.n,calledAt:s.calledAt||0});

  // перерисовка после того, как ссылка уже открылась (отсоединённая <a> не переходит)
  setTimeout(()=>{
    const card=document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
    if(!card) return;
    card.outerHTML=cardHTML(it,0);
    const ta=document.querySelector(`.card[data-id="${CSS.escape(id)}"] .note`); if(ta) autosize(ta);
  },300);
}
