const voiceKey='wiggleSnakes.voice', guide=document.createElement('div');
guide.innerHTML=`<style>
#voice[hidden],#ask[hidden],#help[hidden],.vh[hidden]{display:none}
#voice{top:73px;background:var(--ws-butter)}
#ask,#help{position:fixed;top:0;right:0;bottom:0;left:0;z-index:8;background:var(--ws-scrim-a36);display:grid;place-items:center;overflow:auto;touch-action:pan-y}
#ask section,#help section{box-sizing:border-box;width:86vw;max-width:330px;max-height:92vh;overflow:auto;font-family:inherit;font-size:var(--type-body);font-weight:var(--type-w-regular);line-height:var(--type-lh-ui);text-align:center;color:var(--ws-pond-ink);border-radius:30px 26px 32px 24px;padding:20px;
 background:radial-gradient(circle at 18% 10%,var(--ws-wash-gold-a66),transparent 42%),radial-gradient(circle at 88% 92%,var(--ws-wash-mint-a69),transparent 46%),radial-gradient(circle at 92% 14%,var(--ws-blush-a40),transparent 32%),var(--ws-cream);
 box-shadow:0 8px 25px var(--ws-shadow-green-a22),inset 0 0 0 3px var(--ws-white-a69)}
#ask h2,#help h2{font-family:inherit;font-size:var(--type-heading);font-weight:var(--type-w-heavy);line-height:var(--type-lh-tight);margin:4px 0 8px}
#ask p,#help p{margin:6px 0 14px}
#ask button,#help button{width:100%;font-family:inherit;font-size:var(--type-body);font-weight:var(--type-w-bold);line-height:var(--type-lh-ui);border:none;padding:13px;border-radius:24px 22px 25px 21px;background:var(--ws-leaf);color:white;margin:4px 0;cursor:pointer}
#ask #quiet,#help .soft{background:var(--ws-mint);color:var(--ws-pond-ink-2)}
#ask #why{background:none;color:var(--ws-leaf);font-family:inherit;font-size:var(--type-body);font-weight:var(--type-w-bold);line-height:var(--type-lh-ui);text-decoration:underline;padding:8px}
#help ol{text-align:left;margin:0 0 12px;padding:0;list-style:none;counter-reset:s}
#help li{counter-increment:s;position:relative;padding:7px 4px 7px 44px;margin:4px 0;background:var(--ws-white-a55);border-radius:16px 20px 15px 19px}
#help li:before{content:counter(s);position:absolute;left:8px;top:6px;width:27px;height:27px;border-radius:50%;background:var(--ws-sun-deep);color:var(--ws-pond-ink);font-weight:800;display:grid;place-items:center}
#help b{color:var(--ws-leaf-dark)}
#help .snake{font-size:38px}
</style>
<button class="btn snd" id="voice" hidden></button>
<div id="ask" hidden role="dialog" aria-modal="true" aria-labelledby="voiceTitle">
<section><div style="font-size:38px" aria-hidden="true">&#128013;</div>
<h2 id="voiceTitle">Want to hear me talk?</h2>
<p>Pick a voice to count along in English. You can change it on the map.</p>
<button id="local">Snake voice</button><button id="talk">Device voice</button><button id="quiet">Play without voice</button>
<button id="why">Device voice not working? Get help</button></section></div>
<div id="help" hidden role="dialog" aria-modal="true" aria-labelledby="helpTitle">
<section><div class="snake" aria-hidden="true">&#128013;</div>
<h2 id="helpTitle"></h2><p id="helpWhy"></p><ol id="helpSteps"></ol>
<button class="vh" id="hEngine">${t('hEngine')}</button>
<button class="vh" id="hSettings">${t('hSettings')}</button>
<button class="vh" id="hInstall">${t('hInstall')}</button>
<button class="vh" id="hLouder">${t('hLouder')}</button>
<button id="hLocal">${t('hLocal')}</button><button id="hRetry">${t('hRetry')}</button>
<button class="soft" id="hQuiet">${t('hQuiet')}</button></section></div>`;

const voiceBtn=guide.querySelector('#voice'),ask=guide.querySelector('#ask'),help=guide.querySelector('#help');
let preference=null,checkingVoice=false;
try{preference=localStorage.getItem(voiceKey)}catch(e){}
// The recorded snake voices are always used; the device voice is only a fallback for a missing clip.
// The map's voice button just mutes or unmutes. No first-launch question.
if(preference!=='off')preference='local';
function guideIfIdle(){
 if(ls.won || ls.nudged || ls.idle<11 || !LEVEL.hint || !LEVEL.hint())return;
 ls.nudged=true;
 narrate('hint'+LEVEL.id);
}
function countBerry(){
 ls.idle=0;
 if(ls.eaten<=3)narrate(['','one','two','win1'][ls.eaten]);
}
/* ---- Text-to-speech help: find out why the voice is silent and walk a grown-up through turning it on ---- */
function devicePlatform(){
 const ua=navigator.userAgent||'';
 if(window.GameVoice)return 'app';
 if(/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1))return 'ios';
 if(/Android/.test(ua))return 'android';
 if(/CrOS/.test(ua))return 'chromebook';
 if(/Macintosh|Mac OS X/.test(ua))return 'mac';
 if(/Windows/.test(ua))return 'windows';
 return 'other';
}
// Steps for a grown-up, in the game's language (i18n.js); {voice} names a voice for that language.
const helpSteps=(...keys)=>keys.map(k=>t(k,{voice:t('voiceName')}));
const webSteps={
 ios:()=>helpSteps('ios1','ios2','ios3','stepBack'),
 android:()=>helpSteps('android1','android2','android3','stepBack'),
 mac:()=>helpSteps('mac1','mac2','stepBack'),
 windows:()=>helpSteps('win1','win2','win3'),
 chromebook:()=>helpSteps('cros1','cros2','stepBack'),
 other:()=>helpSteps('other1','other2','stepBack')
};
function showHelp(state){
 const where=devicePlatform(), app=where==='app', show=(id,on)=>guide.querySelector(id).hidden=!on;
 let title=t('helpTitle'),why=t('helpWhy'),steps;
 if(state==='muted'){
  title=t('mutedTitle');why=t('mutedWhy');
  steps=helpSteps('mutedStep1','mutedStep2');
 }else if(app&&state==='no-engine'){
  title=t('engineTitle');why=t('engineWhy');
  steps=helpSteps('engineStep1','engineStep2','stepRetry');
 }else if(app){
  steps=helpSteps('appStep1','appStep2','appStep3');
 }else steps=(webSteps[where]||webSteps.other)();
 guide.querySelector('#helpTitle').textContent=title;
 guide.querySelector('#helpWhy').textContent=why;
 guide.querySelector('#helpSteps').innerHTML=steps.map(s=>'<li>'+s+'</li>').join('');
 show('#hEngine',app&&state==='no-engine');
 show('#hSettings',app&&state!=='muted'&&state!=='no-engine');
 show('#hInstall',app&&state!=='muted'&&state!=='no-engine');
 show('#hLouder',app&&state==='muted');
 ask.hidden=true;help.hidden=false;stopVoice();
}
const langVoice=v=>v.localService&&String(v.lang).toLowerCase().startsWith(LANG); // a device voice for the game's language
function hasWebVoice(){return window.speechSynthesis&&speechSynthesis.getVoices().some(langVoice)}
function checkVoice(){
 checkingVoice=true;
 if(window.GameVoice){GameVoice.check();return}
 if(!window.speechSynthesis)return voiceStatus('no-engine');
 if(hasWebVoice())return voiceStatus('ok');
 let done=false;const finish=()=>{if(!done){done=true;voiceStatus(hasWebVoice()?'ok':'no-voice')}};
 speechSynthesis.addEventListener('voiceschanged',finish);setTimeout(finish,1500);
}
/* Called by the Android app (MainActivity) and by checkVoice() with: ok, muted, no-engine, no-voice or error. */
function voiceStatus(state){
 if(!checkingVoice && help.hidden && preference!=='on')return;
 const asked=checkingVoice||!help.hidden;checkingVoice=false;
 if(state==='ok'){
  if(!asked)return;
  const fixed=!help.hidden;help.hidden=true;savePreference('on');
  if(!fixed&&introWaiting())return; // the intro says hello
  deviceSpeech(fixed?t('talkFixed'):t('talkHi'));
  return;
 }
 savePreference(state==='muted'?'on':'off');
 showHelp(state);
}
function voiceUnavailable(){voiceStatus(window.speechSynthesis?'no-voice':'no-engine')}
let recording=null, speechToken=0;
function stopVoice(){
 speechToken++;
 if(typeof Mouth!=='undefined')Mouth.stop();
 if(recording){recording.pause();recording=null}
 if(window.GameVoice) GameVoice.cancel();
 else if(window.speechSynthesis) speechSynthesis.cancel();
}
/* ---- Three recorded snake voices (voice/render_voices.py). The snake's main colour picks one;
   a voice chosen in the design studio (design.voice) wins over the colour. ---- */
const SNAKE_VOICES=['clover','pip','moss','noodle'];
const VOICE_BY_COLOR={'#ff4f6d':'clover','#ff4fd8':'clover','#ffffff':'clover',
 '#2ec4ff':'pip','#7a5cff':'pip','#2b2b3a':'pip',
 '#5ccf3a':'moss','#8a5a2b':'moss',
 '#ffd23f':'noodle','#ff8a3d':'noodle'};
function snakeVoice(d){
 d=d||(typeof design!=='undefined'?design:{});
 return SNAKE_VOICES.includes(d.voice)?d.voice:(VOICE_BY_COLOR[d.a]||'clover');
}
// English: voices/<snake>/<line>.wav. Other languages: voices/<snake>/<lang>/<line>.ogg (voice/render_languages.py).
// Laughs and the whee have no words, so every language uses the English ones.
const WORDLESS=['emo-whee','emo-laugh'];
function voiceClip(v,id){return LANG==='en'||WORDLESS.includes(id)?'voices/'+v+'/'+id+'.wav':'voices/'+v+'/'+LANG+'/'+id+'.ogg'}
function previewVoice(v){ // studio: the child taps a voice and hears it, whatever the voice setting
 stopVoice();
 const src=voiceClip(v,'intro1'),clip=new Audio(src);recording=clip;
 if(typeof Mouth!=='undefined')Mouth.clip(clip,src,snakeDialogue.intro1,v); // lipsync.js: the maker's big snake says it
 clip.onended=()=>{if(recording===clip)recording=null};
 const p=clip.play();if(p)p.catch(()=>{});
}
/* Now and then a snake makes a happy hiss, a giggle, a yum or a wow in its own voice (dialogue.js emo-*).
   chance: how often this moment gets one. Never over a spoken line, and at most one every 5 s. */
let emoteClip=null,lastEmote=-1e9;
function emote(kind,s,chance){
 if(!voiceEnabled()||document.hidden||Math.random()>(chance==null?.5:chance))return;
 if((recording&&!recording.paused&&!recording.ended)||performance.now()-lastEmote<5000)return;
 const v=(s&&s.pal&&VOICE_BY_COLOR[s.pal.a])||snakeVoice();
 lastEmote=performance.now();
 if(kind==='giggle'||kind==='happy'){const r=Math.random();if(r<2/3)kind=r<1/3?'laugh':'laugh2';} // real laughs, rotated with the spoken line
 const src=voiceClip(v,'emo-'+kind);emoteClip=new Audio(src);
 if(typeof Mouth!=='undefined'&&!Mouth.active())Mouth.clip(emoteClip,src,'',s); // the snake that laughs moves its mouth
 const p=emoteClip.play();if(p)p.catch(()=>{});
}
function narrate(id,done,voice){ // done(): called when the line has finished, if the voice can tell us; voice: say it as that snake (default: the child's snake)
 if(!voiceEnabled()||document.hidden)return;
 stopVoice();
 const text=snakeDialogue[id],token=speechToken;
 if(preference!=='local')return deviceSpeech(text,done,voice);
 const clip=new Audio();
 recording=clip;
 function fallback(){
   if(token!==speechToken||recording!==clip)return;
   recording=null;
   clip.pause();
   deviceSpeech(text,done,voice);
 }
 clip.onerror=fallback;
 clip.onended=()=>{if(recording===clip){recording=null;if(done)done()}};
 clip.src=voiceClip(voice||snakeVoice(),id);
 if(typeof Mouth!=='undefined')Mouth.clip(clip,voiceClip(voice||snakeVoice(),id),text,voice); // lipsync.js: the mouth follows this clip
 const playback=clip.play();
 if(playback)playback.catch(fallback);
}
function deviceSpeech(text,done,voice){ // voice: whose mouth moves (lipsync.js guesses the timing from the words)
 if(window.GameVoice){GameVoice.say(text);if(typeof Mouth!=='undefined')Mouth.speak(text,voice,false);return}
 if(!window.speechSynthesis)return voiceUnavailable();
 const v=speechSynthesis.getVoices().find(langVoice);
 if(!v)return voiceUnavailable();
 const line=new SpeechSynthesisUtterance(text),token=speechToken;line.voice=v;line.rate=.88;
 if(done)line.onend=()=>{if(token===speechToken)done()};
 speechSynthesis.speak(line);
 if(typeof Mouth!=='undefined')Mouth.speak(text,voice,true);
}
function voiceEnabled(){return preference==='on'||preference==='local'}
function readGoal(){if(LEVEL&&!ls.won){
 ls.idle=0;
 const remaining=LEVEL.id===1 && ls.eaten;
 narrate(remaining===1?'more2':remaining===2?'more1':'goal'+LEVEL.id);
}}
let voiceScreen=null, voiceWon=false;
function updateVoiceButton(screen,won){
 voiceScreen=screen; voiceWon=!!won;
 voiceBtn.hidden=voiceScreen!=='map' && !(voiceScreen==='level' && voiceEnabled() && !voiceWon);
 voiceBtn.textContent=voiceScreen==='map'?(voiceEnabled()?'🗣':'🔇'):'↻';
 voiceBtn.dataset.state=voiceScreen==='map'?(voiceEnabled()?'talk':'muted'):'again'; // picks the painted icon (index.html CSS)
 voiceBtn.setAttribute('aria-label',voiceScreen==='map'?(voiceEnabled()?t('muteSnake'):t('letTalk')):t('hearAgain'));
}
function savePreference(p){
 preference=p;try{localStorage.setItem(voiceKey,p)}catch(e){}
 updateVoiceButton(voiceScreen,voiceWon);
}
function chooseVoice(on){
 ask.hidden=true;help.hidden=true;stopVoice();
 if(!on)return savePreference('off');
 savePreference('on');checkVoice();
}
function chooseLocal(){
 checkingVoice=false;ask.hidden=true;help.hidden=true;
 savePreference('local');
 if(voiceScreen==='level'&&!voiceWon)readGoal();else if(!introWaiting())narrate('hello');
}
function initVoiceControls(){
 guide.querySelector('#local').onclick=chooseLocal;
 guide.querySelector('#hLocal').onclick=chooseLocal;
 document.body.appendChild(guide);
 voiceBtn.onclick=()=>{if(voiceScreen!=='map')return readGoal();stopVoice();savePreference(voiceEnabled()?'off':'local');if(voiceEnabled())narrate('hello')};
 guide.querySelector('#talk').onclick=()=>chooseVoice(true);
 guide.querySelector('#quiet').onclick=()=>chooseVoice(false);
 guide.querySelector('#why').onclick=()=>{ask.hidden=true;checkVoice()};
 guide.querySelector('#hQuiet').onclick=()=>chooseVoice(false);
 guide.querySelector('#hRetry').onclick=()=>checkVoice();
 guide.querySelector('#hEngine').onclick=()=>GameVoice.getEngine();
 guide.querySelector('#hSettings').onclick=()=>GameVoice.openSettings();
 guide.querySelector('#hInstall').onclick=()=>GameVoice.installVoice();
 guide.querySelector('#hLouder').onclick=()=>{GameVoice.louder();setTimeout(checkVoice,700)};
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopVoice();
  else if(!help.hidden)setTimeout(()=>{if(!help.hidden)checkVoice()},500); // back from Settings: look again by itself
 });
 const preview=/^#help-([a-z-]+)$/.exec(location.hash); // e.g. #help-no-voice shows that help card
 if(preview)showHelp(preview[1]);
 if(window.speechSynthesis&&!window.GameVoice)speechSynthesis.getVoices();
}
