
const qset = [
  {q:"What is 'Hello' in French?", correct:"Bonjour", choices:["Au revoir","Bonjour","Merci","Oui"]},
  {q:"What is 'Thank you' in French?", correct:"Merci", choices:["S'il vous plaît","Merci","Non","Bonjour"]},
  {q:"How do you say 'Goodbye'?", correct:"Au revoir", choices:["Au revoir","Salut","Allons","Pardon"]},
  {q:"What is 'Yes' in French?", correct:"Oui", choices:["Non","Oui","Peut-être","Jamais"]}
];
let qi=0; let score=0;
function renderQ(){
  const q=qset[qi];
  document.getElementById('question').textContent = q.q;
  const aDiv = document.getElementById('answers'); aDiv.innerHTML='';
  q.choices.forEach(ch=>{
    const btn = document.createElement('button'); btn.textContent=ch; btn.style.display='block'; btn.style.margin='6px 0';
    btn.onclick = ()=> selectAnswer(ch, btn);
    aDiv.appendChild(btn);
  });
  document.getElementById('nextQ').disabled=true;
}
function selectAnswer(choice, btn){
  const q = qset[qi];
  const buttons = document.querySelectorAll('#answers button'); buttons.forEach(b=>b.disabled=true);
  if(choice === q.correct){ score += 10; btn.textContent = '✅ ' + btn.textContent; }
  else { btn.textContent = '❌ ' + btn.textContent; buttons.forEach(b=>{ if(b.textContent === q.correct) b.textContent = '✅ ' + b.textContent; }); }
  document.getElementById('nextQ').disabled=false;
}
document.getElementById('nextQ').addEventListener('click', ()=>{ qi++; if(qi >= qset.length) finishQuiz(); else renderQ(); });
function finishQuiz(){
  // award total score to daily log and total xp
  const logKey = 'fa_dailyLog'; const today=new Date().toISOString().slice(0,10); const log = JSON.parse(localStorage.getItem(logKey)||'[]'); const found=log.find(e=>e.date===today);
  if(found) found.xp += score; else log.push({date:today,xp:score}); localStorage.setItem(logKey, JSON.stringify(log));
  const LSxp = parseInt(localStorage.getItem('fa_xp')||'0',10); localStorage.setItem('fa_xp', String(LSxp + score));
  // streak update
  const last = localStorage.getItem('fa_lastDate'); if(last !== today){ if(last){ const diff=Math.round((new Date(today)-new Date(last))/(1000*60*60*24)); const s=parseInt(localStorage.getItem('fa_streak')||'0',10); if(diff===1) localStorage.setItem('fa_streak', String(s+1)); else localStorage.setItem('fa_streak','1'); } else localStorage.setItem('fa_streak','1'); localStorage.setItem('fa_lastDate', today); }
  alert('Quiz finished! You earned ' + score + ' XP.'); location.href='index.html';
}
renderQ();
