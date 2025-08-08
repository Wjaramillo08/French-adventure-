
/* Main app logic v2: audio, modal dialogs, map unlocking, daily progress */
const LS = {streak:'fa_streak', xp:'fa_xp', lastDate:'fa_lastDate', dailyLog:'fa_dailyLog'};
function todayISO(){ return new Date().toISOString().slice(0,10); }
function readInt(k, fallback=0){ const v=localStorage.getItem(k); return v===null?fallback:parseInt(v,10)||fallback; }
function write(k,v){ localStorage.setItem(k,String(v)); }
let streak = readInt(LS.streak,0);
let xp = readInt(LS.xp,0);
document.getElementById('streak').textContent = streak;
document.getElementById('xp').textContent = xp;
document.getElementById('xpbar').value = xp % 100;
document.getElementById('xpbar').max = 100;

/* Modal helper */
const modal = document.getElementById('modal');
const modalContent = document.getElementById('modal-content');
const modalActions = document.getElementById('modal-actions');
const modalClose = document.getElementById('modal-close');
function showModal(html, actions=[]){
  modalContent.innerHTML = html;
  modalActions.innerHTML = '';
  actions.forEach(a=>{
    const btn = document.createElement('button');
    btn.textContent = a.label;
    btn.onclick = ()=>{ a.onClick(); };
    modalActions.appendChild(btn);
  });
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden','false');
}
function closeModal(){ modal.classList.add('hidden'); modal.setAttribute('aria-hidden','true'); }
modalClose.addEventListener('click', closeModal);

/* Speech synthesis for pronunciation */
function speak(text, lang='fr-FR'){
  if(!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  speechSynthesis.cancel(); // stop anything running
  speechSynthesis.speak(u);
}

/* Map unlocking */
const cities = [
  {name:'Paris', xpNeeded:0},
  {name:'Lyon', xpNeeded:60},
  {name:'Marseille', xpNeeded:140},
  {name:'Bordeaux', xpNeeded:220}
];
function refreshMap(){
  document.querySelectorAll('#map .city').forEach(el=>{
    const name = el.dataset.city;
    const info = cities.find(c=>c.name===name);
    if(!info) return;
    if(xp >= info.xpNeeded){
      el.classList.remove('locked'); el.classList.add('unlocked');
      el.title = name + ' — unlocked';
      el.onclick = ()=> showModal('<h3>'+name+'</h3><p class="muted">Explore phrases and culture for '+name+'</p>', [{label:'Close', onClick: closeModal}]);
    } else {
      el.classList.add('locked'); el.classList.remove('unlocked');
      const need = info.xpNeeded - xp;
      el.title = name + ' — locked. Need ' + need + ' XP';
      el.onclick = ()=> showModal('<h3>'+name+'</h3><p>Locked — earn <strong>'+need+' XP</strong> to unlock.</p>', [{label:'Close', onClick: closeModal}]);
    }
  });
}
refreshMap();

/* XP and streak helpers */
function addXP(amount, reason){
  xp += amount; write(LS.xp,xp);
  const today = todayISO();
  const log = JSON.parse(localStorage.getItem(LS.dailyLog) || '[]');
  const found = log.find(e=>e.date===today);
  if(found) found.xp += amount; else log.push({date:today,xp:amount,reason:reason||''});
  localStorage.setItem(LS.dailyLog, JSON.stringify(log));
  document.getElementById('xp').textContent = xp;
  document.getElementById('xpbar').value = xp % 100;
  refreshMap();
}
function completeLessonCommon(){
  const today = todayISO(); const last = localStorage.getItem(LS.lastDate);
  if(last !== today){
    if(last){
      const diff = Math.round((new Date(today)-new Date(last))/(1000*60*60*24));
      if(diff===1) streak = streak + 1; else streak = 1;
    } else streak = 1;
    write(LS.streak, streak); write(LS.lastDate, today);
    document.getElementById('streak').textContent = streak;
  }
}

/* Quick lesson flow using modal */
document.getElementById('startBtn').addEventListener('click', ()=>{
  // show a small lesson flow: 4 cards then 2-question quiz
  const lessonCards = [
    {en:'Good morning', fr:'Bonjour'},
    {en:'Please', fr:"S'il vous plaît"},
    {en:'Sorry', fr:'Désolé'},
    {en:'See you', fr:'À bientôt'}
  ];
  let i=0; let quizScore=0;
  function showCard(){
    const c = lessonCards[i];
    showModal('<div class="flashcard"><strong>'+c.en+'</strong><div style="margin-top:10px;color:var(--muted)">Tap "Reveal" to see French</div></div>', [
      {label:'🔊 Hear', onClick: ()=> speak(c.fr)},
      {label:'Reveal', onClick: ()=> { modalContent.querySelector('.flashcard').innerHTML += '<div style="margin-top:10px;font-size:1.2rem">'+c.fr+'</div>'; } },
      {label:'Next', onClick: ()=> { i++; if(i<lessonCards.length) showCard(); else runQuiz(); } }
    ]);
  }
  function runQuiz(){
    const qs = [
      {q:"What is 'Bonjour' in English?", correct:'Good morning', choices:['Good morning','Sorry','See you','Please'], xp:5},
      {q:"What is 'Désolé' in English?", correct:'Sorry', choices:['Please','Sorry','Good morning','No'], xp:5}
    ];
    let qi=0;
    function showQ(){
      const q = qs[qi];
      const html = '<div><strong>'+q.q+'</strong></div>';
      showModal(html, q.choices.map(ch=>({label:ch, onClick: ()=>{
        if(ch===q.correct){ addXP(q.xp,'quiz'); modalContent.innerHTML = '<p>Correct! +'+q.xp+' XP</p>'; } else { modalContent.innerHTML = '<p>Incorrect. Correct: '+q.correct+'</p>'; }
        qi++; setTimeout(()=>{ if(qi<qs.length) showQ(); else finish(); },800);
      }})).concat([{label:'Close', onClick: closeModal}]));
    }
    function finish(){
      // fixed reward for finishing lesson
      completeLessonCommon();
      addXP(10,'lesson-complete');
      closeModal();
      showModal('<h3>Lesson Complete</h3><p>You earned XP and advanced your streak. Well done!</p>', [{label:'Nice', onClick: closeModal}]);
    }
    showQ();
  }
  showCard();
});

/* Navigation to pages */
document.getElementById('flashBtn').addEventListener('click', ()=> location.href='flashcards.html');
document.getElementById('quizBtn').addEventListener('click', ()=> location.href='quiz.html');
document.getElementById('progBtn').addEventListener('click', ()=> location.href='progress.html');

/* PWA: register service worker */
if('serviceWorker' in navigator){
  window.addEventListener('load', ()=>{
    navigator.serviceWorker.register('sw.js').catch(()=>{});
  });
}
