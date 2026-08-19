/* precheck.js — pre-check-in flow (TEST MODE) */
(function () {
  const cfg = window.CONFERENCE_CONFIG || {};
  const $ = id => document.getElementById(id);

  // fill host name
  document.querySelectorAll('[data-host]').forEach(el => el.textContent = cfg.CONFERENCE_HOST || 'Ministry');

  const lookupPanel = $('lookupPanel'), confirmPanel = $('confirmPanel'), successPanel = $('successPanel');
  let current = null;

  function show(el){ [lookupPanel, confirmPanel, successPanel].forEach(p => p.classList.add('hidden')); el.classList.remove('hidden'); window.scrollTo({top:0,behavior:'smooth'}); }

  // toggle assistance notes
  $('assist').addEventListener('change', e => $('assistNoteWrap').classList.toggle('hidden', !e.target.checked));

  // LOOKUP
  $('lookupBtn').addEventListener('click', () => {
    const email = $('email').value.trim();
    const order = $('order').value.trim();
    const err = $('lookupError');
    err.textContent = '';

    if (!email && !order) { err.textContent = 'Enter the email you registered with.'; return; }

    let a = email ? TestStore.byEmail(email) : null;
    if (!a && order) a = TestStore.byBarcode(order);

    if (!a) { err.textContent = "We couldn't find a registration with those details. Check the spelling, or visit Help."; return; }
    if (['cancelled','refunded','deleted'].includes(a.registration_status)) {
      err.textContent = "This registration needs assistance. Please see the Help page or the registration desk."; return;
    }

    current = a;
    $('foundName').textContent = TestStore.full(a);
    $('foundTicket').textContent = a.ticket_type;
    $('first').value  = a.first_name || '';
    $('last').value   = a.last_name || '';
    $('phone').value  = a.phone || '';
    $('church').value = a.church_ministry || '';
    $('city').value   = a.city || '';
    $('state').value  = a.state || '';
    show(confirmPanel);
  });

  $('backBtn').addEventListener('click', () => { current = null; show(lookupPanel); });

  // CONFIRM
  $('confirmBtn').addEventListener('click', () => {
    if (!current) return;
    const updates = {
      first_name: $('first').value.trim(),
      last_name:  $('last').value.trim(),
      phone:      $('phone').value.trim(),
      church_ministry: $('church').value.trim(),
      city:       $('city').value.trim(),
      state:      $('state').value.trim().toUpperCase(),
      accessibility_assistance: $('assist').checked,
      assistance_notes: $('assistNote').value.trim()
    };
    const res = TestStore.preCheckIn(current.email, updates);
    if (res.status !== 'pre_checked_in') { alert('Something went wrong. Please try again.'); return; }

    $('successName').textContent = res.name;
    show(successPanel);

    // render the test QR (stands in for the Eventbrite ticket)
    if (window.QRCode) {
      QRCode.toCanvas($('qrCanvas'), res.barcode, { width:180, margin:1,
        color:{ dark:'#141026', light:'#ffffff' } }, err => { if (err) console.warn(err); });
    }
  });

  // Enter key submits lookup
  $('email').addEventListener('keydown', e => { if (e.key === 'Enter') $('lookupBtn').click(); });
})();
