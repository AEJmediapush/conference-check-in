/* ==================================================================
   config.js  —  loaded by EVERY page.
   Holds public settings, TEST-MODE fake attendees, and a small
   localStorage-backed store that stands in for the real database
   until Supabase is connected.

   SAFE to be public: Supabase URL + publishable key, conference info.
   NEVER put here: service-role key, Eventbrite private token.
   ================================================================== */

window.CONFERENCE_CONFIG = {
  /* When true, the site runs entirely in the browser on fake data.
     Flip to false once Supabase + Eventbrite are wired up (later phase). */
  TEST_MODE: true,

  /* ---- Supabase (fill in later; not used while TEST_MODE = true) ---- */
  SUPABASE_URL: "YOUR_SUPABASE_PROJECT_URL",
  SUPABASE_PUBLISHABLE_KEY: "YOUR_SUPABASE_PUBLISHABLE_KEY",
  EVENTBRITE_EVENT_ID: "YOUR_EVENTBRITE_EVENT_ID",

  /* ---- Conference details (from the Eventbrite listing — confirm before launch) ---- */
  CONFERENCE_HOST: "An Evening with Jesus",
  CONFERENCE_NAME: "An Evening with Jesus",
  CONFERENCE_THEME: "A night of worship. An encounter with Him.",
  CONFERENCE_DATE: "Saturday, October 24, 2026",
  CONFERENCE_TIME: "Doors 4:00 PM",
  CONFERENCE_LOCATION: "Entertainment District · 900 E Sanford St, Arlington, TX",

  DEFAULT_SCANNER_STATION: "Main Entrance",
  SCANNER_STATIONS: ["Main Entrance", "East Doors", "West Doors", "VIP Door"]
};

/* ==================================================================
   FAKE ATTENDEES (test mode only)
   The `barcode` is what a test QR should contain.
   ================================================================== */
window.TEST_ATTENDEES = [
  { id:"t01", barcode:"TESTQR-0001", order:"ORD-1001", ticket_type:"General Admission", first_name:"Birdneka", last_name:"Wells",   email:"birdneka.test@example.com", church_ministry:"Gospel Pillars", city:"Mesquite",   state:"TX", registration_status:"active",    pre_checked_in:true  },
  { id:"t02", barcode:"TESTQR-0002", order:"ORD-1002", ticket_type:"VIP",               first_name:"Mary",     last_name:"Johnson", email:"mary.test@example.com",     church_ministry:"Grace Chapel",   city:"Dallas",     state:"TX", registration_status:"active",    pre_checked_in:true  },
  { id:"t03", barcode:"TESTQR-0003", order:"ORD-1003", ticket_type:"Minister",          first_name:"David",    last_name:"Williams",email:"david.test@example.com",    church_ministry:"Cornerstone",    city:"Arlington",  state:"TX", registration_status:"active",    pre_checked_in:true  },
  { id:"t04", barcode:"TESTQR-0004", order:"ORD-1004", ticket_type:"Worker",            first_name:"Angela",   last_name:"Brooks",  email:"angela.test@example.com",   church_ministry:"House of Prayer",city:"Cedar Hill", state:"TX", registration_status:"active",    pre_checked_in:false },
  { id:"t05", barcode:"TESTQR-0005", order:"ORD-1005", ticket_type:"General Admission", first_name:"Marcus",   last_name:"Green",   email:"marcus.test@example.com",   church_ministry:"",               city:"Duncanville",state:"TX", registration_status:"active",    pre_checked_in:true  },
  { id:"t06", barcode:"TESTQR-0006", order:"ORD-1006", ticket_type:"VIP",               first_name:"Latoya",   last_name:"Simmons", email:"latoya.test@example.com",   church_ministry:"New Life",       city:"Fort Worth", state:"TX", registration_status:"active",    pre_checked_in:true  },
  { id:"t07", barcode:"TESTQR-0007", order:"ORD-1007", ticket_type:"General Admission", first_name:"Kevin",    last_name:"Turner",  email:"kevin.test@example.com",    church_ministry:"",               city:"Garland",    state:"TX", registration_status:"active",    pre_checked_in:false },
  { id:"t08", barcode:"TESTQR-0008", order:"ORD-1008", ticket_type:"General Admission", first_name:"Renee",    last_name:"Carter",  email:"renee.test@example.com",    church_ministry:"",               city:"Irving",     state:"TX", registration_status:"cancelled", pre_checked_in:false },
  { id:"t09", barcode:"TESTQR-0009", order:"ORD-1009", ticket_type:"Minister",          first_name:"Samuel",   last_name:"Peterson",email:"samuel.test@example.com",   church_ministry:"Faith Temple",   city:"Plano",      state:"TX", registration_status:"active",    pre_checked_in:true  },
  { id:"t10", barcode:"TESTQR-0010", order:"ORD-1010", ticket_type:"General Admission", first_name:"Diane",    last_name:"Foster",  email:"diane.test@example.com",    church_ministry:"",               city:"Mesquite",   state:"TX", registration_status:"active",    pre_checked_in:true  },
  { id:"t11", barcode:"TESTQR-0011", order:"ORD-1011", ticket_type:"Worker",            first_name:"Priscilla",last_name:"Adams",   email:"priscilla.test@example.com",church_ministry:"Gospel Pillars", city:"Mesquite",   state:"TX", registration_status:"active",    pre_checked_in:true  },
  { id:"t12", barcode:"TESTQR-0012", order:"ORD-1012", ticket_type:"General Admission", first_name:"Terrence", last_name:"Hall",    email:"terrence.test@example.com", church_ministry:"",               city:"DeSoto",     state:"TX", registration_status:"active",    pre_checked_in:false }
];

/* ==================================================================
   TestStore — stands in for the database in TEST MODE.
   Uses localStorage so the Scanner and Dashboard (same site) stay in
   sync across tabs / same-browser devices, mirroring how the real
   check-in function will behave.
   ================================================================== */
window.TestStore = (function () {
  const TEST_ATTENDEES = window.TEST_ATTENDEES || [];
  const CK = "cc_test_checkins";   // { id: {at, station} }
  const PK = "cc_test_precheck";   // { id: {fields...} }

  function read(k){ try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }
  function write(k,v){ localStorage.setItem(k, JSON.stringify(v)); ping(); }
  function ping(){ window.dispatchEvent(new CustomEvent("cc-updated")); }

  function byBarcode(b){
    const v = (b||"").trim();
    return TEST_ATTENDEES.find(a => a.barcode === v || a.order === v || a.id === v) || null;
  }
  function byId(id){ return TEST_ATTENDEES.find(a => a.id === id) || null; }
  function byEmail(e){
    const v = (e||"").trim().toLowerCase();
    return TEST_ATTENDEES.find(a => a.email.toLowerCase() === v) || null;
  }

  function isPreChecked(a){ return !!(a.pre_checked_in || read(PK)[a.id]); }
  function checkinOf(id){ return read(CK)[id] || null; }

  /* mirrors check_in_attendee(): preserves the ORIGINAL check-in time */
  function checkIn(barcode, station){
    const a = byBarcode(barcode);
    if (!a) return { status:"invalid", reason:"not_found" };
    if (["cancelled","refunded","deleted"].includes(a.registration_status))
      return { status:"assistance", reason:a.registration_status, name:full(a), ticket_type:a.ticket_type };

    const ck = read(CK);
    if (ck[a.id])
      return { status:"already_checked_in", name:full(a), ticket_type:a.ticket_type,
               original_checked_in_at:ck[a.id].at, scanner_station:ck[a.id].station };

    ck[a.id] = { at:new Date().toISOString(), station:station||"" };
    write(CK, ck);
    return { status:"checked_in", name:full(a), ticket_type:a.ticket_type,
             checked_in_at:ck[a.id].at, scanner_station:station||"" };
  }

  function manualCheckIn(id, station){
    const a = byId(id); if (!a) return { status:"invalid", reason:"not_found" };
    return checkIn(a.barcode, station);
  }
  function undo(id){ const ck=read(CK); delete ck[id]; write(CK, ck); }

  function preCheckIn(email, fields){
    const a = byEmail(email); if (!a) return { status:"not_found" };
    const pk = read(PK); pk[a.id] = Object.assign({}, pk[a.id], fields, { at:new Date().toISOString() });
    write(PK, pk);
    return { status:"pre_checked_in", name:full(a), ticket_type:a.ticket_type, barcode:a.barcode };
  }

  function search(q){
    const v = (q||"").trim().toLowerCase(); if (!v) return [];
    return TEST_ATTENDEES.filter(a =>
      full(a).toLowerCase().includes(v) ||
      a.email.toLowerCase().includes(v) ||
      a.order.toLowerCase().includes(v) ||
      a.barcode.toLowerCase().includes(v)
    ).slice(0,25);
  }

  function stats(){
    const ck = read(CK);
    const registered = TEST_ATTENDEES.filter(a=>a.registration_status==="active").length;
    const pre = TEST_ATTENDEES.filter(a=>a.registration_status==="active" && isPreChecked(a)).length;
    const arrived = Object.keys(ck).length;
    return { registered, pre, arrived, waiting: Math.max(registered-arrived,0),
             pct: registered ? Math.round((arrived/registered)*100) : 0 };
  }

  function recent(){
    const ck = read(CK);
    return Object.entries(ck).map(([id,info])=>{
      const a = byId(id) || {};
      return { name:full(a), ticket_type:a.ticket_type, at:info.at, station:info.station };
    }).sort((x,y)=> new Date(y.at)-new Date(x.at));
  }

  function velocity(){
    const ck = read(CK), now=Date.now(), mins=m=>m*60000;
    const times = Object.values(ck).map(i=>new Date(i.at).getTime());
    const within = ms => times.filter(t=> now-t <= ms).length;
    return { m5:within(mins(5)), m15:within(mins(15)), m30:within(mins(30)), m60:within(mins(60)) };
  }

  function full(a){ return `${a.first_name||""} ${a.last_name||""}`.trim(); }
  function reset(){ localStorage.removeItem(CK); localStorage.removeItem(PK); ping(); }

  return { byBarcode, byId, byEmail, isPreChecked, checkinOf, checkIn, manualCheckIn,
           undo, preCheckIn, search, stats, recent, velocity, full, reset };
})();
