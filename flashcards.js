
/* Spaced repetition basics: each card has ease and interval, nextReview date.
   User marks 'Easy', 'Good', 'Hard' which updates schedule (simple SM-2-like behavior).
*/
const STORAGE = 'fa_cards_v2';
const defaultCards = [
  {en:'Hello',fr:'Bonjour'}, {en:'Please',fr:"S'il vous plaît"}, {en:'Thank you',fr:'Merci'},
  {en:'Goodbye',fr:'Au revoir'}, {en:'Yes',fr:'Oui'}, {en:'No',fr:'Non'}, {en:'Excuse me',fr:'Excusez-moi'},
  {en:'Good night',fr:'Bonne nuit'}, {en:'How are you?',fr:'Comment ça va?'}, {en:'I love you',fr:'Je t\'aime'},
  {en:'Where is the bathroom?',fr:'Où sont les toilettes?'}, {en:'I don\'t understand',fr:'Je ne comprends pas'},
  {en:'Help',fr:'Au secours'}
];
function todayISO(){ return new Date().toISOString().slice(0,10); }
function makeCard(c){ return Object.assign({ease:2.5,interval:0,reps:0,next:todayISO(),history:[]}, c); }
let cards = JSON.parse(localStorage.getItem(STORAGE) || 'null');
if(!cards){ cards = defaultCards.map(makeCard); localStorage.setItem(STORAGE, JSON.stringify(cards)); }
let idx = 0;
const modal = document.getElementById('modal'); const modalContent = document.getElementById('modal-content'); const modalActions = document.getElementById('modal-actions'); const modalClose = document.getElementById('modal-close');
modalClose.addEventListener('click', ()=> modal.classList.add('hidden'));

function dueCards(){
  const today = todayISO();
  return cards.map((c,i)=>({c,i})).filter(x=> x.c.next <= today);
}
function pickIndex(){ const due = dueCards(); if(due.length===0) return 0; return due[0].i; }

function render(){
  const due = dueCards();
  if(due.length===0){
    document.getElementById('cardArea').textContent = 'All caught up! No cards due today.';
    document.getElementById('controls').innerHTML = '<button onclick="location.href=\'index.html\'">← Back</button>';
    return;
  }
  idx = pickIndex();
  const card = cards[idx];
  document.getElementById('cardArea').innerHTML = '<div><strong>'+card.en+'</strong><div style="margin-top:10px;color:var(--muted)">Tap "Reveal" to see French</div></div>';
  document.getElementById('controls').innerHTML = '';
  const reveal = document.createElement('button'); reveal.textContent='Reveal'; reveal.onclick = ()=>{ document.getElementById('cardArea').innerHTML += '<div style="margin-top:12px;font-size:1.2rem">'+card.fr+'</div>'; };
  const speakBtn = document.createElement('button'); speakBtn.textContent='🔊 Pronounce'; speakBtn.onclick = ()=>{ speak(card.fr); };
  const easy = document.createElement('button'); easy.textContent='Easy'; easy.onclick = ()=>{ gradeCard(5); };
  const good = document.createElement('button'); good.textContent='Good'; good.onclick = ()=>{ gradeCard(4); };
  const hard = document.createElement('button'); hard.textContent='Hard'; hard.onclick = ()=>{ gradeCard(2); };
  document.getElementById('controls').append(reveal, speakBtn, easy, good, hard);
}

function speak(text){ if(!('speechSynthesis' in window)) return; const u=new SpeechSynthesisUtterance(text); u.lang='fr-FR'; speechSynthesis.cancel(); speechSynthesis.speak(u); }

function gradeCard(q){ // q is quality 0-5 (we use 2,4,5)
  const c = cards[idx];
  // simple SM-2-ish update
  if(q < 3){ c.reps = 0; c.interval = 1; c.ease = Math.max(1.3, c.ease - 0.2); }
  else {
    c.reps = (c.reps || 0) + 1;
    if(c.reps === 1) c.interval = 1;
    else if(c.reps === 2) c.interval = 6;
    else c.interval = Math.round(c.interval * c.ease);
    // adjust ease slightly
    c.ease = Math.max(1.3, c.ease + (0.1 * (q-3)));
  }
  // next review date
  const nextDate = new Date(); nextDate.setDate(nextDate.getDate() + c.interval);
  c.next = nextDate.toISOString().slice(0,10);
  c.history = c.history || [];
  c.history.push({date: todayISO(), q:q});
  localStorage.setItem(STORAGE, JSON.stringify(cards));
  // award XP
  const xp = (q>=4)?10:5;
  const logKey = 'fa_dailyLog'; const today=todayISO(); const log = JSON.parse(localStorage.getItem(logKey)||'[]'); const found=log.find(e=>e.date===today); if(found) found.xp+=(xp); else log.push({date:today,xp:xp}); localStorage.setItem(logKey, JSON.stringify(log));
  // update total xp
  const LSxp = parseInt(localStorage.getItem('fa_xp')||'0',10); localStorage.setItem('fa_xp', String(LSxp + xp));
  // show feedback and go to next due card
  modalContent.innerHTML = '<p>Saved. Next review: '+c.next+' — you earned '+xp+' XP</p>';
  modal.classList.remove('hidden');
  setTimeout(()=>{ modal.classList.add('hidden'); render(); },800);
}

document.getElementById('next').addEventListener('click', ()=>{ idx = (idx+1)%cards.length; render(); });
document.getElementById('prev').addEventListener('click', ()=>{ idx = (idx-1+cards.length)%cards.length; render(); });
document.getElementById('shuffle').addEventListener('click', ()=>{ cards.sort(()=>Math.random()-0.5); render(); });

render();
