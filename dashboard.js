/* dashboard.js — live command center (TEST MODE) */
(function () {
  const $ = id => document.getElementById(id);
  let filter = 'all';

  function timeFmt(iso){ return iso ? new Date(iso).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : ''; }

  function renderStats(){
    const s = TestStore.stats();
    $('sRegistered').textContent = s.registered;
    $('sPre').textContent = s.pre;
    $('sArrived').textContent = s.arrived;
    $('sWaiting').textContent = s.waiting;
    $('sPct').textContent = s.pct;
    const v = TestStore.velocity();
    $('v5').textContent = v.m5; $('v15').textContent = v.m15; $('v30').textContent = v.m30; $('v60').textContent = v.m60;
  }

  function renderFeed(){
    const feed = $('feed');
    const rows = TestStore.recent();
    if (!rows.length){ feed.innerHTML = '<li class="feed-empty">No arrivals yet. Scan a ticket to see it here in real time.</li>'; return; }
    feed.innerHTML = '';
    rows.slice(0,20).forEach(r => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="f-check">✓</span>' +
        '<span class="f-name">'+r.name+'</span>' +
        '<span class="f-meta">'+r.ticket_type+'<br>'+timeFmt(r.at)+(r.station?' · '+r.station:'')+'</span>';
      feed.appendChild(li);
    });
  }

  function passesFilter(a, ck){
    switch(filter){
      case 'all': return true;
      case 'arrived': return !!ck;
      case 'waiting': return !ck && a.registration_status==='active';
      case 'pre': return TestStore.isPreChecked(a);
      case 'notpre': return !TestStore.isPreChecked(a);
      default: return a.ticket_type === filter;   // VIP / Minister / Worker / General Admission
    }
  }

  function renderTable(){
    const tb = $('tbody'); tb.innerHTML = '';
    TEST_ATTENDEES.forEach(a => {
      const ck = TestStore.checkinOf(a.id);
      if (!passesFilter(a, ck)) return;
      const pre = TestStore.isPreChecked(a);
      const vip = a.ticket_type === 'VIP';
      const tr = document.createElement('tr');
      tr.innerHTML =
        '<td>'+TestStore.full(a)+'</td>'+
        '<td><span class="badge '+(vip?'vip':'')+'">'+a.ticket_type+'</span></td>'+
        '<td>'+(pre?'<span class="badge pre">Pre-checked</span>':'<span class="badge waiting">—</span>')+'</td>'+
        '<td>'+(ck?'<span class="badge arrived">Arrived</span>':'<span class="badge waiting">Waiting</span>')+'</td>'+
        '<td>'+(ck?timeFmt(ck.at):'—')+'</td>'+
        '<td>'+(ck&&ck.station?ck.station:'—')+'</td>';
      tb.appendChild(tr);
    });
    if (!tb.children.length) tb.innerHTML = '<tr><td colspan="6" style="color:var(--ivory-faint);padding:24px">No attendees match this filter.</td></tr>';
  }

  function renderAll(){ renderStats(); renderFeed(); renderTable(); }

  /* filters */
  $('filters').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    filter = b.dataset.f;
    $('filters').querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c===b));
    renderTable();
  });

  /* CSV export */
  $('exportBtn').addEventListener('click', () => {
    const head = ['Name','Email','Ticket','Pre-checked','Arrived','Check-in time','Station'];
    const lines = [head.join(',')];
    TEST_ATTENDEES.forEach(a => {
      const ck = TestStore.checkinOf(a.id);
      const row = [ TestStore.full(a), a.email, a.ticket_type,
        TestStore.isPreChecked(a)?'yes':'no', ck?'yes':'no',
        ck?new Date(ck.at).toLocaleString():'', ck&&ck.station?ck.station:'' ]
        .map(v => '"'+String(v).replace(/"/g,'""')+'"');
      lines.push(row.join(','));
    });
    const blob = new Blob([lines.join('\n')], {type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'conference-checkins-test.csv'; a.click();
    URL.revokeObjectURL(url);
  });

  /* reset */
  $('resetLink').addEventListener('click', e => {
    e.preventDefault();
    if (confirm('Clear all TEST check-ins and pre-check-ins? (Test data only.)')) { TestStore.reset(); renderAll(); }
  });

  /* clock + live refresh */
  function tick(){ $('clock').textContent = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', second:'2-digit'}); }
  tick(); setInterval(tick, 1000);

  // live: same tab (custom event) + other tabs/devices (storage event) + slow refresh for relative times
  window.addEventListener('cc-updated', renderAll);
  window.addEventListener('storage', e => { if (e.key && e.key.indexOf('cc_test_')===0) renderAll(); });
  setInterval(renderStats, 5000);

  renderAll();
})();
