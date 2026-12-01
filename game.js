
const $=id=>document.getElementById(id);
let vocab={middle:[],high:[]}, state=null, current=null, setItems=[], setIndex=0, setCorrect=0, setWrong=[], answered=false, reviewMode=false, reviewTab="wrong", pendingEvolution=null, speechEnabled=true;
const STORE="fuwamoko_v7_save";
const courseNames={middle:"中学生コース",high:"高校生コース"};
const evoNames=[
 ["ふわもこ","はねもこ","ほしもこ","もりもこ"],
 ["そらもこ","ひかりもこ","もこドラ","はなもこ"],
 ["きらめきもこ","おおぞらもこ","でんせつもこ","にじもこ"]
];
const evoEmoji={"ふわもこ":"🐥","はねもこ":"🐤","ほしもこ":"🐥✨","もりもこ":"🐥🌿","そらもこ":"🐤☁️","ひかりもこ":"🐥💫","もこドラ":"🐲","はなもこ":"🐥🌸","きらめきもこ":"🌟🐥","おおぞらもこ":"🪽🐤","でんせつもこ":"👑🐥","にじもこ":"🌈🐥"};
const defaultState=()=>({course:null,exp:0,level:1,mastered:[],wrong:{},seen:{},daily:{},lastDay:"",streak:0,evolution:0,forms:[],setPos:0,sound:true,started:false});
function load(){try{const s=JSON.parse(localStorage.getItem(STORE));return s?{...defaultState(),...s}:defaultState()}catch(e){return defaultState()}}
function save(){localStorage.setItem(STORE,JSON.stringify(state));updateTop()}
function dayKey(){return new Date().toLocaleDateString("en-CA")}
function activeWords(){return vocab[state.course]||[]}
function masteredCount(){return state.mastered.length}
function threshold(){return state.course==="middle"?[40,80,200]:[60,120,300]}
function xpNeed(lv){return 50+Math.max(0,lv-1)*25}
function updateTop(){$("level").textContent="Lv."+state.level;$("exp").textContent=state.exp+" EXP";$("soundToggle").textContent=state.sound?"♪ ON":"♪ OFF";$("continueGame").disabled=!state.course&&!state.started}
function show(id){["home","course","quiz","result","review","settings","evolution","clear"].forEach(x=>$(x).classList.toggle("hidden",x!==id))}
function beep(freq=660,dur=.09){if(!state.sound)return;try{const c=new(window.AudioContext||window.webkitAudioContext)();let o=c.createOscillator(),g=c.createGain();o.frequency.value=freq;g.gain.value=.04;o.connect(g);g.connect(c.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,c.currentTime+dur);o.stop(c.currentTime+dur);o.onended=()=>c.close()}catch(e){}}
function speak(text){if(!state.sound||!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(text);u.lang="en-US";u.rate=.88;speechSynthesis.cancel();speechSynthesis.speak(u)}
function addExp(n){state.exp+=n;while(state.exp>=xpNeed(state.level)){state.exp-=xpNeed(state.level);state.level++;beep(880,.2)}}
function pet(){const form=state.forms[state.forms.length-1];const emoji=form?evoEmoji[form]:"🐥";$("mokoQuiz").textContent=emoji;$("mokoHome").textContent=emoji}
function progress(){const total=activeWords().length;$("progressBar").style.width=(setIndex/5*100)+"%";$("setProgress").textContent=(setIndex+1)+" / 5"}
function dueWrong(){return activeWords().filter(w=>state.wrong[w.id]&&!state.mastered.includes(w.id))}
function chooseQuestionPool(){
 let pool=activeWords().filter(w=>!state.mastered.includes(w.id));
 if(reviewMode){pool=dueWrong();if(!pool.length)pool=activeWords().filter(w=>!state.mastered.includes(w.id))}
 return pool;
}
function begin(course,review=false){
 state.course=course;state.started=true;reviewMode=review;setIndex=0;setCorrect=0;setWrong=[];state.setPos=0;
 if(review){let p=dueWrong();if(!p.length){alert("復習する単語はありません。");show("home");return;}setItems=p.slice(0,5)}
 else setItems=makeSet();
 $("courseLabel").textContent=courseNames[course];show("quiz");renderQuestion();save()
}
function makeSet(){
 const pool=chooseQuestionPool();if(!pool.length){checkClear();return []}
 const due=pool.filter(w=>state.wrong[w.id]);const fresh=pool.filter(w=>!state.wrong[w.id]);
 const chosen=[];while(chosen.length<5&&(due.length||fresh.length)){let arr=due.length?due:fresh;let ix=Math.floor(Math.random()*arr.length);chosen.push(arr.splice(ix,1)[0]);}
 return chosen;
}
function renderQuestion(){
 if(!setItems.length){show("home");return}
 current=setItems[setIndex];answered=false;$("question").textContent=current.en;$("feedback").className="feedback hidden";$("explanation").className="explanation hidden";$("nextQuestion").classList.add("hidden");$("choices").innerHTML="";
 const distractors=activeWords().filter(w=>w.id!==current.id).sort(()=>Math.random()-.5).slice(0,3);
 const opts=[current,...distractors].sort(()=>Math.random()-.5);
 opts.forEach(w=>{let b=document.createElement("button");b.textContent=w.ja;b.onclick=()=>answer(w.id===current.id,b,opts);$("choices").appendChild(b)});
 progress();pet();$("setFooter").textContent=reviewMode?"復習モード":"正解すると自動で次へ進むよ";
}
function answer(ok,btn,opts){
 if(answered)return;answered=true;const today=dayKey();const w=current;
 [...$("choices").children].forEach(b=>{b.disabled=true;if(b.textContent===w.ja)b.classList.add("correct")});
 if(ok){
  setCorrect++;addExp(5);state.daily[today]=(state.daily[today]||0)+1;
  const wrong=state.wrong[w.id];
  if(wrong){if(wrong.lastDay!==today){wrong.streak=(wrong.streak||0)+1;wrong.lastDay=today}if(wrong.streak>=3){delete state.wrong[w.id];if(!state.mastered.includes(w.id))state.mastered.push(w.id)}}else if(!state.mastered.includes(w.id)){state.mastered.push(w.id)}
  $("feedback").textContent="せいかい！ +5 EXP";$("feedback").className="feedback good";$("mokoQuiz").textContent=(state.forms.length?evoEmoji[state.forms.at(-1)]:"🐥")+" ✨";beep(780);
  save();setTimeout(()=>advance(),650);
 }else{
  setWrong.push(w);if(!state.wrong[w.id])state.wrong[w.id]={streak:0,lastDay:""};state.wrong[w.id].streak=0;state.wrong[w.id].lastDay=today;state.seen[w.id]=true;
  btn.classList.add("wrong");$("feedback").textContent="おしい！もう一度覚えよう";$("feedback").className="feedback bad";beep(220,.15);
  $("explanation").innerHTML=`<b>${esc(w.en)}</b>：${esc(w.ja)}<p><b>覚え方：</b>${esc(w.hint||"英語と日本語を声に出して結びつけよう。")}</p><p><b>例文：</b>${esc(w.example)}<br>${esc(w.exampleJa)}</p><button id="speakExample">🔊 例文を聞く</button>`;
  $("explanation").classList.remove("hidden");$("speakExample").onclick=()=>speak(w.example);$("nextQuestion").classList.remove("hidden");save();
 }
}
function advance(){setIndex++;if(setIndex>=setItems.length){finishSet();return}renderQuestion()}
function finishSet(){
 $("progressBar").style.width="100%";$("resultScore").textContent=`${setCorrect} / ${setItems.length} 問正解　・　覚えた単語 ${masteredCount()} / ${activeWords().length}`;
 $("wrongSummary").innerHTML=setWrong.length?`<p>今回まちがえた単語</p>${setWrong.map(w=>`<div class="reviewItem"><b>${esc(w.en)}</b><small>${esc(w.ja)}</small></div>`).join("")}`:"<p>全問正解！すばらしい！</p>";
 show("result");save();checkEvolution();
}
function checkEvolution(){
 const thresholds=threshold();let next=state.evolution;
 if(next<3 && masteredCount()>=thresholds[next]){pendingEvolution=next;showEvolution(next)}
}
function showEvolution(stage){
 $("evoText").textContent=`${stage+1}回目の進化！好きな姿を選んでね。`;
 $("evoMoko").textContent=state.forms.length?evoEmoji[state.forms.at(-1)]:"🐥";
 $("evoChoices").innerHTML="";
 evoNames[stage].forEach(name=>{let b=document.createElement("button");b.textContent=(evoEmoji[name]||"🐥")+" "+name;b.onclick=()=>{state.forms[stage]=name;state.evolution=stage+1;beep(980,.25);save();if(stage===2&&masteredCount()>=activeWords().length){show("clear")}else show("result")};$("evoChoices").appendChild(b)});
 show("evolution");
}
function checkClear(){if(state.course&&masteredCount()===activeWords().length&&state.evolution>=3)show("clear")}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function openReview(tab="wrong"){
 reviewTab=tab;renderReview();show("review")
}
function renderReview(){
 document.querySelectorAll(".reviewTabs button").forEach(b=>b.classList.toggle("selected",b.dataset.tab===reviewTab));
 const wrong=dueWrong(),learned=activeWords().filter(w=>state.mastered.includes(w.id));const arr=reviewTab==="wrong"?wrong:learned;
 $("reviewCount").textContent=reviewTab==="wrong"?`間違えた単語：${wrong.length}語`:`覚えた単語：${learned.length}語`;
 $("reviewList").innerHTML=arr.length?arr.map(w=>`<div class="reviewItem"><b>${esc(w.en)}</b><small>${esc(w.ja)} ・ ${w.type==="phrase"?"熟語・表現":"単語"}</small></div>`).join(""):"<p class='muted'>まだ単語はありません。</p>";
 $("reviewQuiz").style.display=wrong.length?"block":"none";
}
async function init(){
 try{vocab=await fetch("vocabulary.json").then(r=>r.json())}catch(e){$("home").innerHTML="<h2>単語データを読み込めませんでした</h2><p>GitHub PagesなどHTTPSのサイトで開いてください。</p>";return}
 state=load();speechEnabled=state.sound;updateTop();pet();
 if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
}
$("newGame").onclick=()=>show("course");
$("courseBack").onclick=()=>show("home");
document.querySelectorAll(".courseChoice").forEach(b=>b.onclick=()=>begin(b.dataset.course,false));
$("continueGame").onclick=()=>{if(state.course){reviewMode=false;setItems=makeSet();setIndex=0;setCorrect=0;setWrong=[];$("courseLabel").textContent=courseNames[state.course];show("quiz");renderQuestion()}};
$("reviewOpen").onclick=()=>{if(!state.course){alert("先にコースを選んでね。");show("course")}else openReview()};
document.querySelectorAll(".reviewTabs button").forEach(b=>b.onclick=()=>{reviewTab=b.dataset.tab;renderReview()});
$("reviewQuiz").onclick=()=>begin(state.course,true);$("reviewBack").onclick=()=>show("home");
$("settingsOpen").onclick=()=>show("settings");$("settingsBack").onclick=()=>show("home");
$("soundSetting").onchange=e=>{state.sound=e.target.checked;save()};$("soundToggle").onclick=()=>{state.sound=!state.sound;$("soundSetting").checked=state.sound;save()};
$("speakWord").onclick=()=>speak(current.en);
$("nextQuestion").onclick=()=>advance();
$("nextSet").onclick=()=>{reviewMode=false;setIndex=0;setCorrect=0;setWrong=[];setItems=makeSet();if(setItems.length){show("quiz");renderQuestion()}};
$("toHome").onclick=()=>{pet();show("home")};$("clearHome").onclick=()=>show("home");
window.addEventListener("beforeunload",save);
init();
