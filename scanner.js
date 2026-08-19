/* scanner.js — QR scanner + check-in (TEST MODE) */
(function () {
  const cfg = window.CONFERENCE_CONFIG || {};
  const $ = id => document.getElementById(id);

  let station = cfg.DEFAULT_SCANNER_STATION || 'Entrance A';
  let locked = false;              // debounce: ignore scans while a result is up
  let soundOn = true;
  let html5 = null;

  /* ---- station selector ---- */
  const stationSel = $('station');
  (cfg.SCANNER_STATIONS || [station]).forEach(s => {
    const o = document.createElement('option'); o.value = s; o.textContent = s;
    if (s === station) o.selected = true; stationSel.appendChild(o);
  });
  stationSel.addEventListener('change', e => station = e.target.value);

  /* ---- clock ---- */
  function tick(){ $('clock').textContent = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', second:'2-digit'}); }
  tick(); setInterval(tick, 1000);

  /* ---- sound + haptics ---- */
  $('soundToggle').addEventListener('click', e => {
    soundOn = !soundOn;
    e.currentTarget.textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off';
    e.currentTarget.setAttribute('aria-pressed', String(soundOn));
  });
  function beep(ok){
    if (!soundOn) return;
    try{
      const ctx = new (window.AudioContext||window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = ok ? 880 : 300; o.type = 'sine';
      g.gain.setValueAtTime(.001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(.25, ctx.currentTime+.01);
      g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime+.25);
      o.start(); o.stop(ctx.currentTime+.26);
    }catch(_){}
  }
  function buzz(pattern){ if (navigator.vibrate) try{ navigator.vibrate(pattern); }catch(_){} }

  /* ---- result overlay ---- */
  const overlay = $('result');
  const timeFmt = iso => iso ? new Date(iso).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : '';

  function showResult(res){
    const ico=$('rIco'), verdict=$('rVerdict'), name=$('rName'),
          l1=$('rLine1'), l2=$('rLine2'), help=$('rHelp');
    overlay.className = 'result show';
    help.classList.add('hidden');
    l1.textContent=''; l2.textContent='';

    if (res.status === 'checked_in'){
      overlay.classList.add('verified'); ico.textContent='✓'; verdict.textContent='Verified';
      name.textContent = res.name; l1.textContent = 'Checked in · ' + res.ticket_type;
      l2.textContent = timeFmt(res.checked_in_at) + (res.scanner_station ? ' · ' + res.scanner_station : '');
      beep(true); buzz(60);
    } else if (res.status === 'already_checked_in'){
      overlay.classList.add('dupe'); ico.textContent='⚠'; verdict.textContent='Already checked in';
      name.textContent = res.name;
      l1.textContent = 'Original check-in ' + timeFmt(res.original_checked_in_at) + (res.scanner_station ? ' · ' + res.scanner_station : '');
      help.classList.remove('hidden'); beep(false); buzz([40,60,40]);
    } else if (res.status === 'assistance'){
      overlay.classList.add('assist'); ico.textContent='✕'; verdict.textContent='Needs assistance';
      name.textContent = res.name || '';
      l1.textContent = 'This registration requires help at the desk.';
      help.classList.remove('hidden'); beep(false); buzz([40,60,40]);
    } else { // invalid / not_found
      overlay.classList.add('invalid'); ico.textContent='✕'; verdict.textContent='Ticket not verified';
      name.textContent = '';
      l1.textContent = 'We could not verify this ticket.';
      help.classList.remove('hidden'); beep(false); buzz([40,60,40]);
    }

    locked = true;
    clearTimeout(showResult._t);
    // auto-return on success; leave issues up until dismissed
    if (res.status === 'checked_in') showResult._t = setTimeout(resume, 2200);
  }

  function resume(){ overlay.className = 'result'; locked = false; }
  $('rNext').addEventListener('click', resume);
  $('rHelp').addEventListener('click', () => { window.location.href = 'help.html'; });

  /* ---- the one check-in entry point ---- */
  function handleScan(value){
    if (locked) return;
    const res = TestStore.checkIn(value, station);
    showResult(res);
  }

  /* ---- camera ---- */
  function startCamera(){
    if (!window.Html5Qrcode){ cameraFail(); return; }
    html5 = new Html5Qrcode('reader', { verbose:false });
    const config = { fps:10, qrbox:{width:250,height:250}, aspectRatio:1.0 };
    html5.start({ facingMode:'environment' }, config,
      decoded => handleScan(decoded),
      () => {}  // per-frame decode errors are normal; ignore
    ).catch(() => {
      // try any camera, then give up gracefully
      html5.start({ facingMode:'user' }, config, decoded => handleScan(decoded), () => {})
        .catch(cameraFail);
    });
  }
  function cameraFail(){
    $('cameraMsg').classList.remove('hidden');
    $('statusDot').classList.add('off');
    $('statusText').textContent = 'Camera off';
  }
  startCamera();

  /* ---- manual search ---- */
  const sheet = $('searchSheet'), input = $('searchInput'), resultsEl = $('searchResults');
  function maskEmail(e){
    const [u,d] = (e||'').split('@'); if(!d) return e;
    const m = s => s.length<=2 ? s[0]+'•' : s[0] + '•'.repeat(Math.max(1,s.length-2)) + s[s.length-1];
    return m(u) + '@' + m(d);
  }
  $('searchOpen').addEventListener('click', () => { sheet.classList.add('show'); input.focus(); });
  $('searchClose').addEventListener('click', () => { sheet.classList.remove('show'); });

  input.addEventListener('input', () => {
    const rows = TestStore.search(input.value);
    if (!input.value.trim()){ resultsEl.innerHTML = '<p class="empty-note">Start typing to find an attendee.</p>'; return; }
    if (!rows.length){ resultsEl.innerHTML = '<p class="empty-note">No matches.</p>'; return; }
    resultsEl.innerHTML = '';
    rows.forEach(a => {
      const done = !!TestStore.checkinOf(a.id);
      const row = document.createElement('div');
      row.className = 'result-row' + (done?' done':'');
      row.innerHTML =
        '<div><div class="rr-name">'+TestStore.full(a)+'</div>'+
        '<div class="rr-sub">'+maskEmail(a.email)+' · '+a.ticket_type+'</div></div>'+
        '<span class="rr-badge">'+(done?'Checked in':'Check in')+'</span>';
      if (!done) row.addEventListener('click', () => openConfirm(a));
      resultsEl.appendChild(row);
    });
  });

  /* ---- manual confirm modal ---- */
  const modal = $('confirmModal'); let pending = null;
  function openConfirm(a){
    pending = a;
    $('mName').textContent = TestStore.full(a);
    $('mEmail').textContent = maskEmail(a.email);
    $('mTicket').textContent = a.ticket_type;
    modal.classList.add('show');
  }
  $('mCancel').addEventListener('click', () => { modal.classList.remove('show'); pending=null; });
  $('mConfirm').addEventListener('click', () => {
    if (!pending) return;
    const res = TestStore.manualCheckIn(pending.id, station);
    modal.classList.remove('show');
    sheet.classList.remove('show');
    pending = null; input.value=''; resultsEl.innerHTML='';
    showResult(res);
  });

  /* ---- TEST-mode simulate buttons ---- */
  if (cfg.TEST_MODE && Array.isArray(window.TEST_ATTENDEES)){
    const box = $('testTools');
    TEST_ATTENDEES.slice(0,6).forEach(a => {
      const b = document.createElement('button');
      b.className = 'btn btn-ghost';
      b.style.flex = '0 1 auto';
      b.textContent = a.barcode;
      b.title = TestStore.full(a);
      b.addEventListener('click', () => handleScan(a.barcode));
      box.appendChild(b);
    });
  } else {
    $('testTools').classList.add('hidden');
  }
})();
