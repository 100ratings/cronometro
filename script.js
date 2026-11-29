document.addEventListener('DOMContentLoaded', () => {
    const worldClockIcon = document.getElementById('icon-world-clock');
    // --- Elementos do DOM ---
    const timeDisplay = document.getElementById('timeDisplay');
    const lapsContainer = document.querySelector('.laps');
    const lapTimeDisplay = document.getElementById('lapTimeDisplay');
    const startStopBtn = document.getElementById('startStopBtn');
    const resetLapBtn = document.getElementById('resetLapBtn');

    // Detecta Android
    const isAndroid = () => /Android/i.test(navigator.userAgent);

    // Fullscreen (aciona no ícone do relógio mundial, apenas Android)
    const toggleFullScreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.()?.catch?.(()=>{});
        } else {
            if (document.exitFullscreen) document.exitFullscreen();
        }
    };

    if (worldClockIcon) {
        worldClockIcon.addEventListener('click', () => {
            if (isAndroid()) toggleFullScreen();
        });
    }

    // --- Estado ---
    let startTime = 0;
    let elapsedTime = 0;
    let timerInterval = null;
    let isRunning = false;

    // --- Helpers ---
    function getTimeParts(time) {
        const totalMilliseconds = Math.max(0, time);
        const hundredths = String(Math.floor((totalMilliseconds % 1000) / 10)).padStart(2, '0');
        const seconds = String(Math.floor((totalMilliseconds / 1000) % 60)).padStart(2, '0');
        const minutes = String(Math.floor((totalMilliseconds / (1000 * 60)) % 60)).padStart(2, '0');
        return { minutes, seconds, hundredths };
    }

    // Fixed text nodes maintain the same geometry at every centisecond.
    const groups=['cl-g1','cl-g2','cl-g3'].map(id=>document.getElementById(id));
    function updateDisplay(displayTime) {
        const { minutes, seconds, hundredths } = getTimeParts(displayTime);
        const values=[minutes, seconds, hundredths];
        groups.forEach((el,i)=>{ if(el.textContent!==values[i])el.textContent=values[i]; });
        if(lapsContainer.style.display !== 'none' && lapTimeDisplay) {
            lapTimeDisplay.textContent=minutes+':'+seconds+','+hundredths;
        }
    }

    // Ajuste para que MMSSCC seja múltiplo de 9
    function snapToNearestMultipleOfNine(timeInMillis) {
        const minutes = Math.floor((timeInMillis / (1000 * 60)) % 60);
        const seconds = Math.floor((timeInMillis / 1000) % 60);
        const centiseconds = Math.floor((timeInMillis % 1000) / 10);
        const completeNumber = minutes * 10000 + seconds * 100 + centiseconds;

        const remainder = completeNumber % 9;
        let targetNumber;
        if (remainder === 0) {
            targetNumber = completeNumber;
        } else if (remainder <= 4) {
            targetNumber = completeNumber - remainder; // arredonda p/ baixo
        } else {
            targetNumber = completeNumber + (9 - remainder); // arredonda p/ cima
        }
        if (targetNumber === 0) targetNumber = 9;

        const targetMinutes = Math.floor(targetNumber / 10000);
        const targetSeconds = Math.floor((targetNumber % 10000) / 100);
        const targetCentiseconds = targetNumber % 100;

        return (targetMinutes * 60000) + (targetSeconds * 1000) + (targetCentiseconds * 10);
    }

    // --- Núcleo ---
    function startTimer() {
        if (isRunning) return;
        isRunning = true;
        startTime = Date.now() - elapsedTime;

        lapsContainer.style.display = 'block';

        timerInterval = setInterval(() => {
            const currentElapsedTime = Date.now() - startTime;
            updateDisplay(currentElapsedTime);
        }, 10);

        // rótulos pt-BR
        startStopBtn.textContent = 'Parar';
        startStopBtn.classList.remove('start');
        startStopBtn.classList.add('stop');
        resetLapBtn.textContent = 'Volta';
        resetLapBtn.disabled = false;
        resetLapBtn.classList.remove('dim');
    }

    function stopTimer() {
        if (!isRunning) return;
        isRunning = false;
        clearInterval(timerInterval);
        timerInterval = null;

        const finalRawElapsedTime = Date.now() - startTime;
        const snappedElapsedTime = snapToNearestMultipleOfNine(finalRawElapsedTime);
        elapsedTime = snappedElapsedTime;

        updateDisplay(elapsedTime);

        // rótulos pt-BR
        startStopBtn.textContent = 'Iniciar';
        startStopBtn.classList.remove('stop');
        startStopBtn.classList.add('start');
        resetLapBtn.textContent = 'Zerar';
        // permanece habilitado
    }

    function resetTimer() {
        if (isRunning) {
            clearInterval(timerInterval);
            timerInterval = null;
            isRunning = false;
        }

        elapsedTime = 0;
        startTime = 0;

        updateDisplay(elapsedTime);
        lapsContainer.style.display = 'none';

        // rótulos pt-BR
        startStopBtn.textContent = 'Iniciar';
        startStopBtn.classList.remove('stop');
        startStopBtn.classList.add('start');
        resetLapBtn.textContent = 'Zerar';
        resetLapBtn.disabled = true;
        resetLapBtn.classList.add('dim');
    }

    // --- Eventos ---
    startStopBtn.addEventListener('click', () => {
        if (isRunning) { stopTimer(); } else { startTimer(); }
    });

    resetLapBtn.addEventListener('click', () => {
        if (isRunning) {
            // Placeholder de Volta (não implementado)
            console.log('Botão Volta pressionado — funcionalidade de volta não implementada.');
        } else {
            resetTimer();
        }
    });

    // --- Inicialização ---
    lapsContainer.style.display = 'none';
    resetLapBtn.disabled = true;
        resetLapBtn.classList.add('dim');
    updateDisplay(0);

    initInterface();
});

/* Approved Stopword layout and portable positioning, independent of the timer engine. */
const VERSION = '2.0.1';
const POSITION_KEY = 'cronometro-position-v1';
const PREFIX = 'STOPWORD-POS-1:';
const DEFAULT_POSITION = Object.freeze({navYLatest:0,navYFlush:0,clockY:40,controlsY:-16,lapsY:-10});
const LIMITS = {navYLatest:[-80,160],navYFlush:[-40,160],clockY:[-140,140],controlsY:[-80,80],lapsY:[-80,80]};
const $ = id => document.getElementById(id);
let positions = {...DEFAULT_POSITION};
function validatePositions(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    if (Object.keys(value).length !== Object.keys(LIMITS).length) return null;
    const result = {};
    for (const [key, [min,max]] of Object.entries(LIMITS)) {
        const n=value[key];
        if (!Object.prototype.hasOwnProperty.call(value,key) || !Number.isInteger(n) || n<min || n>max) return null;
        result[key]=n;
    }
    return result;
}
function loadPositions() {
    try { const saved=validatePositions(JSON.parse(localStorage.getItem(POSITION_KEY))); if(saved)positions=saved; } catch (_) {}
}
function savePositions(value=positions) {
    try { localStorage.setItem(POSITION_KEY,JSON.stringify(value)); return true; } catch (_) { return false; }
}
function applyPositions() {
    const root = document.documentElement.style;
    root.setProperty('--nav-y',positions.navYLatest+'px');
    root.setProperty('--clock-y',positions.clockY+'px');
    root.setProperty('--controls-y',positions.controlsY+'px');
    root.setProperty('--laps-y',positions.lapsY+'px');
}
function exportPosition(){return PREFIX+JSON.stringify(positions);}
function importPosition(text) {
    const code=String(text||'').trim();
    if(!code.startsWith(PREFIX)||code.length>1000)return 'invalid';
    try {
        const next=validatePositions(JSON.parse(code.slice(PREFIX.length)));
        if(!next)return 'invalid';
        if(!savePositions(next))return 'error';
        positions=next;applyPositions();return 'saved';
    }catch(_){return 'invalid';}
}
function fitTime(){
    const device=$('device'), time=$('timeDisplay'), inner=$('cl-inner');
    const width=device.clientWidth||390, height=device.clientHeight||844, avail=width-40;
    let size=Math.round(Math.min(width*.208,height*.145,112));
    time.style.fontSize=size+'px';
    let guard=0;
    while(inner.getBoundingClientRect().width>avail&&size>20&&guard++<60){size-=2;time.style.fontSize=size+'px';}
}
function showStableLayout(){
    const dev=$('device');
    let previous='',stable=0,frames=0;
    const measure=()=>{
        fitTime();
        const rects=[dev,$('safe-measure'),$('timeDisplay'),$('cl-controls'),$('cl-rule'),$('cl-tabs')].map(el=>{
            const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(n=>Math.round(n*10)/10).join(',');
        });
        const now=rects.join('|');
        stable=now===previous?stable+1:0;previous=now;
        if(stable>=2 || ++frames>=24) dev.classList.add('ready');
        else requestAnimationFrame(measure);
    };
    requestAnimationFrame(measure);
}
const PARTS = [
    {key:'navYLatest',label:'Barra inferior',up:1},
    {key:'clockY',label:'Cronômetro inteiro',up:-1},
    {key:'controlsY',label:'Botões',up:-1},
    {key:'lapsY',label:'Linha e voltas',up:-1}
];
function openSettings(){
    $('settings').inert=false;$('settings').classList.add('show');$('clockscreen').inert=true;
    $('set-done').focus({preventScroll:true});updateVersionUI();
}
function closeSettings(){
    $('settings').classList.remove('show');$('settings').inert=true;$('clockscreen').inert=false;
    $('icon-stopwatch').focus({preventScroll:true});
}
function openLivePosition(){
    const panel=$('live-position');
    $('settings').classList.remove('show');$('settings').inert=true;
    panel.innerHTML=`
      <div class="live-row">
        <select id="live-part" aria-label="Elemento">${PARTS.map(p=>'<option value="'+p.key+'">'+p.label+'</option>').join('')}</select>
        <output id="live-value" for="live-offset"></output>
        <button type="button" id="live-done">Concluído</button>
      </div>
      <input type="range" step="1" class="range" id="live-offset" aria-label="Posição" aria-describedby="live-value">
      <div class="nudge">
        <button type="button" id="live-up">Cima 1 px</button>
        <button type="button" id="live-down">Baixo 1 px</button>
        <button type="button" id="live-reset">Restaurar</button>
      </div>
      <div class="nudge live-actions">
        <button type="button" id="live-save">Salvar</button>
        <button type="button" id="live-export">Exportar</button>
        <button type="button" id="live-import">Importar</button>
      </div>
      <div class="live-transfer hidden" id="live-transfer">
        <textarea id="live-code" rows="3" maxlength="1000" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Código de posição"></textarea>
        <div class="nudge">
          <button type="button" id="live-transfer-action"></button>
          <button type="button" id="live-transfer-close">Fechar</button>
        </div>
      </div>
      <div class="live-status" id="live-status" role="status" aria-live="polite"></div>`;
    panel.classList.remove('hidden');
    const part=$('live-part'), input=$('live-offset'), code=$('live-code'), transfer=$('live-transfer'), transferAction=$('live-transfer-action');
    let mode='';
    const status=msg=>{$('live-status').textContent=msg;};
    const current=()=>PARTS.find(p=>p.key===part.value);
    const sync=()=>{
        const c=current(), [min,max]=LIMITS[c.key], v=positions[c.key];
        input.min=min;input.max=max;input.value=v;
        $('live-value').textContent=(v>0?'+':'')+v+' px';
        $('live-up').disabled=v+c.up<min||v+c.up>max;
        $('live-down').disabled=v-c.up<min||v-c.up>max;
    };
    const change=v=>{
        const c=current(),[min,max]=LIMITS[c.key];
        positions[c.key]=Math.min(max,Math.max(min,v));
        applyPositions();sync();savePositions();
        if(mode==='export')code.value=exportPosition();status('');
    };
    const closeTransfer=()=>{mode='';code.blur();code.value='';transfer.classList.add('hidden');status('');};
    const openTransfer=v=>{
        mode=v;code.readOnly=v==='export';code.value=v==='export'?exportPosition():'';
        code.placeholder=v==='import'?'Cole o código aqui':'';
        transferAction.textContent=v==='export'?'Copiar código':'Aplicar ajustes';
        transfer.classList.remove('hidden');status(v==='export'?'Copie o código para guardar os ajustes':'');
    };
    part.addEventListener('change',sync);
    input.addEventListener('input',()=>change(input.valueAsNumber));
    $('live-up').onclick=()=>change(positions[current().key]+current().up);
    $('live-down').onclick=()=>change(positions[current().key]-current().up);
    $('live-reset').onclick=()=>change(DEFAULT_POSITION[current().key]);
    $('live-save').onclick=()=>status(savePositions()?'Ajustes salvos ✓':'Não foi possível salvar');
    $('live-export').onclick=()=>openTransfer('export');
    $('live-import').onclick=()=>openTransfer('import');
    $('live-transfer-close').onclick=closeTransfer;
    transferAction.onclick=async()=>{
        if(mode==='import'){
            const result=importPosition(code.value);
            if(result==='invalid'){status('Código inválido, nenhum ajuste foi alterado');return;}
            if(result==='error'){status('Não foi possível salvar');return;}
            closeTransfer();sync();status('Ajustes importados e salvos ✓');return;
        }
        const value=code.value;let copied=false;
        try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(value);copied=true;}}catch(_){}
        if(mode!=='export'||code.value!==value)return;
        if(!copied){code.focus({preventScroll:true});code.select();code.setSelectionRange(0,value.length);try{copied=document.execCommand('copy');}catch(_){}}
        status(copied?'Código copiado ✓':'Selecione e copie o código manualmente');
    };
    $('live-done').onclick=()=>{closeTransfer();panel.classList.add('hidden');openSettings();};
    sync();part.focus({preventScroll:true});
}
/* Update contract from the attached specification: startup only + explicit manual check. */
let remoteVersion=null, updateReloading=false, updateChecking=false, updateStatus='Verificando…';
function compareVersions(a,b){
    const A=String(a).split('.').map(Number),B=String(b).split('.').map(Number);
    for(let i=0;i<Math.max(A.length,B.length);i++){const x=A[i]||0,y=B[i]||0;if(x>y)return 1;if(x<y)return -1;}
    return 0;
}
function updateAvailable(){return !!remoteVersion&&compareVersions(remoteVersion,VERSION)>0;}
function updateVersionUI(){
    $('versionText').textContent='v'+VERSION;
    $('updateState').textContent=updateStatus;
    $('checkUpdatesBtn').disabled=updateChecking||updateReloading;
    $('updateBtn').disabled=!updateAvailable()||updateChecking||updateReloading;
}
function updateApp(){
    if(updateReloading||!updateAvailable())return;
    updateReloading=true;updateVersionUI();
    const url=new URL('./',location.href);url.searchParams.set('v',remoteVersion);url.searchParams.set('t',String(Date.now()));
    window.location.replace(url.href);
}
async function checkUpdates(autoApply=false){
    if(updateChecking||updateReloading)return;
    updateChecking=true;updateStatus='Verificando…';updateVersionUI();
    const controller=typeof AbortController!=='undefined'?new AbortController():null;
    const timeout=controller?setTimeout(()=>controller.abort(),6000):null;
    try{
        const opts={cache:'no-store'};if(controller)opts.signal=controller.signal;
        const response=await fetch('./version.json?check='+Date.now(),opts);
        if(!response.ok)throw Error('HTTP '+response.status);
        const data=await response.json();if(!data||typeof data.version!=='string'||!/^\d+\.\d+\.\d+$/.test(data.version))throw Error('Versão inválida');
        remoteVersion=data.version;updateStatus=updateAvailable()?'Nova versão disponível':'Atualizado';
        if(autoApply&&updateAvailable()&&new URL(location.href).searchParams.get('v')!==remoteVersion)updateApp();
    }catch(_){remoteVersion=null;updateStatus='Não foi possível verificar';}
    finally{if(timeout!==null)clearTimeout(timeout);updateChecking=false;updateVersionUI();}
}
/* Two-finger swipe down; leave single-finger taps and all timer controls untouched. */
function installSettingsGesture(){
    const screen=$('clockscreen');
    let origin=null, locked=false;
    const clear=e=>{origin=null;locked=e.touches.length>0;};
    screen.addEventListener('touchstart',e=>{
        if(e.touches.length===1){origin=null;locked=false;return;}
        if(e.touches.length!==2 || locked){origin=null;locked=true;return;}
        origin=Array.from(e.touches,t=>({id:t.identifier,x:t.clientX,y:t.clientY}));
        if(e.cancelable)e.preventDefault();
    },{passive:false});
    screen.addEventListener('touchmove',e=>{
        if(!origin || locked || e.touches.length!==2)return;
        if(e.cancelable)e.preventDefault();
        const current=Array.from(e.touches);
        const delta=origin.map(p=>{
            const t=current.find(t=>t.identifier===p.id);
            return t?{x:t.clientX-p.x,y:t.clientY-p.y}:null;
        });
        if(delta.some(d=>!d || d.y < -24 || Math.abs(d.x)>48) ||
           Math.abs(delta[0].x-delta[1].x)>48 || Math.abs(delta[0].y-delta[1].y)>56){
            origin=null;locked=true;return;
        }
        if(delta.every(d=>d.y>=64 && Math.abs(d.x)<=Math.max(24,d.y*.65))){
            origin=null;locked=true;openSettings();
        }
    },{passive:false});
    screen.addEventListener('touchend',clear,{passive:true});
    screen.addEventListener('touchcancel',clear,{passive:true});
    // Accessible desktop alternative, not triggered by touch or mouse taps.
    $('icon-stopwatch').addEventListener('keydown',e=>{
        if(e.key==='Enter' || e.key===' '){e.preventDefault();openSettings();}
    });
}
function initInterface(){
    loadPositions();applyPositions();
    installSettingsGesture();
    $('set-done').addEventListener('click',closeSettings);
    $('settings-position').addEventListener('click',openLivePosition);
    $('checkUpdatesBtn').addEventListener('click',()=>checkUpdates(false));
    $('updateBtn').addEventListener('click',updateApp);
    let resizePending=false;
    window.addEventListener('resize',()=>{if(!resizePending){resizePending=true;requestAnimationFrame(()=>{resizePending=false;fitTime();});}});
    showStableLayout();
    checkUpdates(true);
}
