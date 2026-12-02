(function () {
  "use strict";
  var C = window.PURE_CONFIG;
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var prizeById = {};
  C.prizes.forEach(function (p) { prizeById[p.id] = p; });
  var locByPrefix = {}, locById = {};
  C.locations.forEach(function (l) { locByPrefix[l.prefix] = l; locById[l.id] = l; });
  var perBowl = C.prizes.reduce(function (s, p) { return s + p.perLocation; }, 0);
  var money = function (n) { return "$" + Number(n).toLocaleString("en-US"); };

  /* ---------- Storage: persists on the live domain, falls back to memory in sandboxed previews ---------- */
  var mem = {};
  var store = (function () {
    var s = null;
    try { s = window["local" + "Storage"]; var t = "__pure"; s.setItem(t, "1"); s.removeItem(t); } catch (e) { s = null; }
    return {
      get: function (k) { try { var v = s ? s.getItem(k) : mem[k]; return v ? JSON.parse(v) : null; } catch (e) { return null; } },
      set: function (k, v) { var j = JSON.stringify(v); mem[k] = j; try { if (s) s.setItem(k, j); } catch (e) {} }
    };
  })();
  var KEY = function (code) { return "pure-bf26-" + code; };

  var state = { code: null, prize: null, loc: null, drawn: false, claim: null };
  function save() {
    if (!state.code) return;
    store.set(KEY(state.code), { drawn: state.drawn, claim: state.claim });
  }

  /* ---------- Fill config driven text ---------- */
  document.querySelectorAll("[data-cfg]").forEach(function (el) {
    var v = el.getAttribute("data-cfg").split(".").reduce(function (o, k) { return o && o[k]; }, C);
    if (v) el.textContent = v;
  });
  document.querySelectorAll('a[href="rules.html"]').forEach(function (a) { a.href = C.links.rules; });

  /* ---------- Screens ---------- */
  var current = null;
  function show(id, opts) {
    opts = opts || {};
    document.querySelectorAll(".screen").forEach(function (s) { s.classList.toggle("is-active", s.id === id); });
    document.body.classList.toggle("is-deep", id !== "s-intro" && id !== "s-loading");
    current = id;
    if (!opts.keepScroll) window.scrollTo(0, 0);
    var h = document.querySelector("#" + id + " [tabindex='-1']");
    if (h && !opts.noFocus) setTimeout(function () { h.focus({ preventScroll: true }); }, 60);
  }

  /* ---------- Ambient drift ---------- */
  (function drift() {
    if (reduce) return;
    var box = $("drift"), n = window.innerWidth < 700 ? 10 : 16;
    for (var i = 0; i < n; i++) {
      var d = document.createElement("span");
      d.className = "drop" + (i % 5 === 0 ? " g" : "");
      d.style.left = (Math.random() * 100) + "%";
      d.style.setProperty("--t", (9 + Math.random() * 10).toFixed(1) + "s");
      d.style.setProperty("--dl", (-Math.random() * 18).toFixed(1) + "s");
      d.style.setProperty("--x", ((Math.random() - 0.5) * 160).toFixed(0) + "px");
      d.style.setProperty("--r", ((Math.random() - 0.5) * 720).toFixed(0) + "deg");
      d.style.transform = "scale(" + (0.6 + Math.random() * 0.7).toFixed(2) + ")";
      box.appendChild(d);
    }
    for (i = 0; i < 18; i++) {
      var s = document.createElement("span");
      s.className = "spark";
      s.style.left = (Math.random() * 100) + "%";
      s.style.top = (Math.random() * 100) + "%";
      s.style.setProperty("--t", (2.5 + Math.random() * 4).toFixed(1) + "s");
      s.style.setProperty("--dl", (-Math.random() * 6).toFixed(1) + "s");
      box.appendChild(s);
    }
  })();

  /* ---------- Sound (off by default, synthesized, no files) ---------- */
  var soundOn = !!C.soundOnByDefault, actx = null;
  function ac() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    if (actx && actx.state === "suspended") actx.resume();
    return actx;
  }
  function tone(freq, start, dur, vol, type) {
    var a = ac(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + start;
    o.type = type || "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  var sfx = {
    tap: function () { if (soundOn) tone(880, 0, 0.12, 0.05, "triangle"); },
    shuffle: function () {
      if (!soundOn) return; var a = ac(); if (!a) return;
      var len = a.sampleRate * 1.4, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (0.5 + 0.5 * Math.sin(i / a.sampleRate * 38)) * 0.25;
      var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      f.type = "bandpass"; f.frequency.value = 2400; f.Q.value = 0.8; g.gain.value = 0.18;
      src.buffer = buf; src.connect(f); f.connect(g); g.connect(a.destination); src.start();
    },
    win: function (big) {
      if (!soundOn) return;
      var notes = big ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [659.25, 830.61, 987.77];
      notes.forEach(function (n, i) { tone(n, i * 0.11, 0.9, 0.07, "sine"); tone(n * 2, i * 0.11, 0.5, 0.02, "triangle"); });
    }
  };
  var soundBtn = $("soundBtn");
  function paintSound() {
    soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false");
    soundBtn.setAttribute("aria-label", soundOn ? "Sound on. Turn sound off" : "Sound off. Turn sound on");
  }
  paintSound();
  soundBtn.addEventListener("click", function () { soundOn = !soundOn; paintSound(); if (soundOn) { ac(); sfx.tap(); } });

  /* ---------- Confetti ---------- */
  var confetti = (function () {
    var cv = $("confetti"), ctx = cv.getContext("2d"), parts = [], raf = null, dpr = Math.min(2, window.devicePixelRatio || 1);
    var cols = ["#A68F69", "#C4AF8C", "#E0C68E", "#F3E2B8", "#F3F2F0", "#D9A92A", "#1a1a1a"];
    function size() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
    function burst(count, opts) {
      if (reduce) return;
      opts = opts || {}; size();
      var ox = (opts.x != null ? opts.x : 0.5) * innerWidth, oy = (opts.y != null ? opts.y : 0.4) * innerHeight;
      for (var i = 0; i < count; i++) {
        var ang = Math.random() * Math.PI * 2, sp = 4 + Math.random() * (opts.power || 9);
        parts.push({ x: ox, y: oy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 6, w: 5 + Math.random() * 6, h: 8 + Math.random() * 10,
          r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[(Math.random() * cols.length) | 0], life: 0, max: 140 + Math.random() * 80, strip: Math.random() < 0.3 });
      }
      if (!raf) loop();
    }
    function rain(count) {
      if (reduce) return; size();
      for (var i = 0; i < count; i++) {
        parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3,
          w: 5 + Math.random() * 6, h: 8 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: cols[(Math.random() * cols.length) | 0], life: 0, max: 320, strip: Math.random() < 0.3 });
      }
      if (!raf) loop();
    }
    function loop() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts = parts.filter(function (p) { return p.life < p.max && p.y < innerHeight + 40; });
      parts.forEach(function (p) {
        p.life++; p.vy += 0.18; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx + Math.sin(p.life / 12) * 0.6; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
        ctx.fillStyle = p.c;
        if (p.strip) ctx.fillRect(-1, -p.h, 2, p.h * 2); else ctx.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.life / 9)), p.w, p.h * Math.abs(Math.cos(p.life / 9)) + 1);
        ctx.restore();
      });
      if (parts.length) raf = requestAnimationFrame(loop); else { raf = null; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    }
    return { burst: burst, rain: rain };
  })();

  /* ---------- Coupon markup ---------- */
  function couponEl(p) {
    var d = document.createElement("div");
    d.className = "coupon t-" + p.tier;
    d.setAttribute("role", "img");
    d.setAttribute("aria-label", "PURE coupon: " + p.list);
    var logo = p.tier === "grand" ? "assets/logo-reverse.webp" : "assets/logo-dark.webp";
    d.innerHTML = '<div class="coupon__in"><img class="coupon__logo" src="' + logo + '" alt="" width="384" height="133">' +
      "<small></small><strong></strong><i><b></b></i><em></em>" +
      '<p class="coupon__foot">A gift for you <span aria-hidden="true">·</span> PURE Medical Spa</p></div>';
    d.querySelector("small").textContent = p.tag;
    d.querySelector("strong").textContent = p.main;
    d.querySelector("em").textContent = p.sub;
    return d;
  }
  var isBig = function (p) { return p.tier !== "ivory"; };

  /* ---------- Intro ---------- */
  function countTo(el, to, ms, fmt) {
    if (reduce) { el.textContent = fmt(to); return; }
    var t0 = performance.now();
    (function tick(now) {
      var f = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - f, 3);
      el.textContent = fmt(Math.round(to * e));
      if (f < 1) requestAnimationFrame(tick);
    })(t0);
  }
  function startIntro() {
    $("introBowl").textContent = perBowl + " are waiting in your " + state.loc.name + " bowl.";
    show("s-intro");
    setTimeout(function () { countTo($("poolNum"), perBowl * C.locations.length, 1600, function (n) { return n; }); }, reduce ? 0 : 750);
  }
  $("startBtn").addEventListener("click", function () { sfx.tap(); show("s-draw"); setupBowl(); });

  /* ---------- Bowl draw (visual language from the PURE Events prize bowl) ---------- */
  var bowlBuilt = false, els = [], fanFrom = [], listBuilt = false;
  function buildList() {
    if (listBuilt) return; listBuilt = true;
    var ul = $("inbowlList");
    C.prizes.forEach(function (p) {
      var li = document.createElement("li"); li.setAttribute("data-id", p.id); if (p.tier !== "ivory") li.className = "is-top";
      li.innerHTML = "<b></b><span></span>"; li.firstChild.textContent = p.perLocation; li.lastChild.textContent = p.list; ul.appendChild(li);
    });
  }
  function setupBowl() {
    var bowl = $("bowl"), items = $("items"), total = perBowl;
    $("drawLoc").textContent = state.loc.name; $("inbowlLoc").textContent = state.loc.name;
    buildList();
    if (state.drawn) { showReveal(false); return; }
    if (bowlBuilt) return;
    bowlBuilt = true;
    var seed = 11; var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var VIS = 78, pos = [], y = 388;
    while (pos.length < VIS) {
      var hw = 152 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 150) / 262, 2))) - 24;
      var per = Math.max(2, Math.floor(2 * hw / 31));
      for (var k = 0; k < per && pos.length < VIS; k++) pos.push([200 - hw + (2 * hw) * (k / (per - 1)) + (rnd() - 0.5) * 8, y + (rnd() - 0.5) * 9]);
      y -= 15.5;
    }
    // The real bowl: 75 ivory coupons and one Golden, Silver and Bronze Ticket near the top.
    var tiers = pos.map(function () { return "ivory"; });
    var top = pos.map(function (p, i) { return i; }).sort(function (a, b) { return pos[a][1] - pos[b][1]; });
    ["gold", "silver", "bronze"].forEach(function (t, i) { tiers[top[3 + i * 5]] = t; });
    fanFrom = [top[0], top[5], top[10]];
    pos.forEach(function (p, i) {
      var d = document.createElement("div");
      d.className = "pc t-" + tiers[i];
      d.style.left = (p[0] / 400 * 100) + "%"; d.style.top = (p[1] / 470 * 100) + "%"; d.style.zIndex = Math.round(p[1]);
      d.style.setProperty("--r", ((rnd() - 0.5) * 50).toFixed(1) + "deg"); d.style.setProperty("--n", i);
      d.style.setProperty("--jx", ((rnd() - 0.5) * 16).toFixed(1) + "px"); d.style.setProperty("--jy", ((rnd() - 0.5) * 12).toFixed(1) + "px");
      d.style.setProperty("--dd", (0.5 + rnd() * 0.5).toFixed(2) + "s");
      items.appendChild(d); els.push(d);
    });
    var countEl = $("bowlCount");
    if (reduce) { bowl.classList.add("is-filled", "is-settled"); countEl.textContent = total; return; }
    requestAnimationFrame(function () { requestAnimationFrame(function () { bowl.classList.add("is-filled"); }); });
    countTo(countEl, total, VIS * 22 + 700, function (n) { return n; });
    setTimeout(function () { bowl.classList.add("is-settled"); }, VIS * 22 + 900);
  }

  var drawing = false;
  $("drawBtn").addEventListener("click", function () {
    if (drawing) return; drawing = true;
    var btn = $("drawBtn"); btn.disabled = true; btn.textContent = "Shuffling";
    var stage = $("stage"), bowl = $("bowl");
    $("drawLive").textContent = "Shuffling the bowl";
    if (reduce) { openFan(); return; }
    bowl.classList.add("is-settled");
    sfx.shuffle();
    stage.classList.add("is-shuffle");
    setTimeout(function () { stage.classList.remove("is-shuffle"); openFan(); }, 1500);
  });
  function openFan() {
    var fan = $("fan"), bowl = $("bowl");
    bowl.classList.add("is-lifting");
    fanFrom.forEach(function (i) { if (els[i]) els[i].style.opacity = "0"; });
    fan.innerHTML = "";
    fan.classList.add("is-rising");
    for (var k = 0; k < 3; k++) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "fc"; b.style.setProperty("--k", k);
      b.setAttribute("aria-label", "Coupon " + (k + 1) + " of 3");
      b.innerHTML = '<span class="fc__in"><span class="fc__face fc__back"><img src="assets/logo-reverse.webp" alt="" width="384" height="133"><i></i></span><span class="fc__face fc__front"><b></b></span></span>';
      b.addEventListener("click", pick);
      fan.appendChild(b);
    }
    $("drawAct").hidden = true;
    $("draw-h").textContent = "Pick your coupon";
    $("drawLead").textContent = "Three coupons rose to the top. Trust your instinct and tap the one that's yours.";
    $("drawLive").textContent = "Three coupons are ready. Pick one.";
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      fan.classList.remove("is-rising");
      setTimeout(function () { fan.classList.add("is-ready"); var f = fan.querySelector(".fc"); if (f) f.focus({ preventScroll: true }); }, reduce ? 0 : 750);
    }); });
    sfx.tap();
  }
  function pick(e) {
    var fan = $("fan"), chosen = e.currentTarget, cards = Array.prototype.slice.call(fan.children);
    if (fan.classList.contains("is-done")) return;
    fan.classList.add("is-done"); fan.classList.remove("is-ready");
    var p = state.prize, front = chosen.querySelector(".fc__front");
    front.classList.add("t-" + p.tier); front.querySelector("b").textContent = p.main;
    var idx = cards.indexOf(chosen), stageW = $("stage").getBoundingClientRect().width;
    chosen.style.setProperty("--px", ([0.32, 0, -0.32][idx] * stageW) + "px");
    cards.forEach(function (c) { if (c !== chosen) c.classList.add("is-away"); });
    chosen.classList.add("is-picked");
    sfx.tap();
    setTimeout(finishDraw, reduce ? 0 : 1300);
  }
  function finishDraw() {
    state.drawn = true; save();
    showReveal(true);
  }
  function showReveal(celebrate) {
    var p = state.prize;
    $("bowl").hidden = true;
    $("drawAct").hidden = true;
    $("drawLead").textContent = isBig(p) ? "There is only one of these in the entire " + state.loc.name + " bowl." : "This one is all yours.";
    var hit = document.querySelector('#inbowlList li[data-id="' + p.id + '"]'); if (hit) hit.classList.add("is-hit");
    $("draw-h").textContent = isBig(p) ? "You found a " + p.tag : "Look what you picked";
    $("drawStep").firstChild.textContent = "Your prize ";
    $("revealKicker").textContent = isBig(p) ? "Rare find" : "You won";
    var slot = $("revealCoupon"); slot.innerHTML = ""; slot.appendChild(couponEl(p));
    $("reveal").hidden = false;
    $("drawLive").textContent = "You won: " + p.list;
    if (celebrate) {
      sfx.win(isBig(p));
      var r = slot.getBoundingClientRect();
      var y = (r.top + r.height / 2) / innerHeight;
      confetti.burst(isBig(p) ? 180 : 90, { y: Math.min(0.6, Math.max(0.2, y)), power: isBig(p) ? 12 : 8 });
      if (isBig(p)) setTimeout(function () { confetti.rain(140); }, 500);
    }
    var h = $("draw-h"); setTimeout(function () { h.focus({ preventScroll: true }); }, 60);
    slot.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }
  $("claimBtn").addEventListener("click", function () { sfx.tap(); openClaim(); });

  /* ---------- Claim form ---------- */
  (function buildForm() {
    var seg = $("locSeg");
    C.locations.forEach(function (l) {
      var lab = document.createElement("label");
      lab.innerHTML = '<input type="radio" name="location" value="' + l.id + '"><span></span>';
      lab.querySelector("span").textContent = l.name;
      seg.appendChild(lab);
    });
    var calls = $("calls");
    C.locations.forEach(function (l) {
      var li = document.createElement("li");
      li.innerHTML = '<a href="tel:' + l.tel + '"></a>';
      li.firstChild.textContent = l.full;
      var s = document.createElement("span"); s.textContent = l.phone; li.firstChild.appendChild(s);
      calls.appendChild(li);
    });
  })();
  function openClaim() {
    var p = state.prize, mini = $("claimMini");
    mini.innerHTML = '<span class="mini__chip t-' + p.tier + '" aria-hidden="true"></span><p>Your instant prize<strong></strong></p>';
    mini.querySelector("strong").textContent = p.list;
    var r = document.querySelector('input[name="location"][value="' + state.loc.id + '"]'); if (r) r.checked = true;
    $("locHint").textContent = "Your prize came from the " + state.loc.name + " bowl and is redeemed at PURE " + state.loc.name + ".";
    show("s-claim");
  }

  function setErr(field, msg, inputEl) {
    $("e-" + field).textContent = msg || "";
    if (inputEl) inputEl.setAttribute("aria-invalid", msg ? "true" : "false");
    if (inputEl && msg) inputEl.setAttribute("aria-describedby", "e-" + field); else if (inputEl) inputEl.removeAttribute("aria-describedby");
  }
  function validate() {
    var ok = true, first = null;
    var name = $("f-name"), phone = $("f-phone"), email = $("f-email"), loc = document.querySelector('input[name="location"]:checked'), rules = $("f-rules");
    var n = name.value.trim();
    if (n.split(/\s+/).length < 2) { setErr("name", "Please add your first and last name.", name); ok = false; first = first || name; } else setErr("name", "", name);
    var digits = phone.value.replace(/\D/g, "");
    if (digits.length === 11 && digits[0] === "1") digits = digits.slice(1);
    if (digits.length !== 10) { setErr("phone", "Please enter a 10 digit mobile number.", phone); ok = false; first = first || phone; } else setErr("phone", "", phone);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) { setErr("email", "Please enter a valid email.", email); ok = false; first = first || email; } else setErr("email", "", email);
    if (!loc) { setErr("location", "Choose the PURE location you visit."); ok = false; first = first || document.querySelector('input[name="location"]'); } else setErr("location", "");
    if (!rules.checked) { setErr("rules", "Please agree to the Official Rules to enter."); ok = false; first = first || rules; } else setErr("rules", "");
    if (first) first.focus();
    return ok ? { name: n, phone: digits, email: email.value.trim(), location: loc.value } : null;
  }

  function send(payload) {
    var s = C.submit, ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
    var p;
    if (s.mode === "googleForm" && s.googleForm.action.indexOf("YOUR_FORM_ID") < 0) {
      var f = s.googleForm.fields, body = new URLSearchParams();
      Object.keys(f).forEach(function (k) { if (f[k] && payload[k] != null) body.append(f[k], payload[k]); });
      p = fetch(s.googleForm.action, { method: "POST", mode: "no-cors", body: body, signal: ctrl && ctrl.signal });
    } else if (s.mode === "webhook" && s.webhook.url.indexOf("YOUR_WEBHOOK") < 0) {
      p = fetch(s.webhook.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload), signal: ctrl && ctrl.signal });
    } else {
      p = Promise.resolve("local");
    }
    return p.then(function (r) { clearTimeout(timer); return r === "local" ? "local" : "sent"; }, function (e) { clearTimeout(timer); throw e; });
  }
  function payloadFor(claim) {
    var loc = locById[claim.location];
    return {
      name: claim.name, phone: claim.phone, email: claim.email, location: loc ? loc.name : claim.location,
      bowl: state.loc.name, prize: state.prize.list, prizeId: state.prize.id,
      code: state.code, zenotiCode: zenotiCode(), submittedAt: claim.at, source: "early-access-game"
    };
  }

  $("claimForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = validate(); if (!v) return;
    var btn = $("submitBtn"), note = $("formNote");
    btn.disabled = true; btn.textContent = "Locking it in";
    state.claim = { name: v.name, phone: v.phone, email: v.email, location: v.location, at: new Date().toISOString(), sent: false };
    save();
    send(payloadFor(state.claim)).then(function () {
      state.claim.sent = true; save(); renderResult(true);
    }).catch(function () {
      // Keep the entry on the device and retry next visit. The player still sees the result.
      state.claim.sent = false; save();
      note.textContent = "Saved. We'll finish sending your claim next time you open this link.";
      renderResult(true);
    }).then(function () { btn.disabled = false; btn.textContent = "Claim my prize"; });
  });

  /* ---------- Result ---------- */
  function zenotiCode() {
    if (state.voucher) return state.voucher;
    var t = (C.zenotiCodes || {})[state.code.slice(0, 3)] || {};
    return t[state.prize.id] || ("BF" + state.code.slice(0, 3) + (state.prize.key || state.prize.id.toUpperCase()));
  }
  function prettyCode() { return state.code.slice(0, 3) + " " + state.code.slice(3); }
  function renderResult(celebrate) {
    var p = state.prize, cl = state.claim, loc = state.loc || locById[cl.location];
    $("resName").textContent = cl.name.split(/\s+/)[0];
    var slot = $("resCoupon"); slot.innerHTML = ""; slot.appendChild(couponEl(p));
    $("zCode").textContent = zenotiCode();
    $("resExp").textContent = p.expiry || C.campaign.couponExpiry;
    $("zName").textContent = cl.name;
    $("resCode").textContent = prettyCode();
    $("zLoc").textContent = loc.name;
    $("resLoc").textContent = "PURE " + loc.name;
    $("resAddr").textContent = loc.address + ". " + loc.phone;
    $("resCall").href = "tel:" + loc.tel;
    $("resCall").textContent = "Call " + loc.phone;
    var book = $("bookBtn");
    if (loc.bookingUrl) { book.href = loc.bookingUrl; book.target = "_blank"; book.rel = "noopener"; book.textContent = "Book appointment"; }
    else { book.href = "tel:" + loc.tel; book.removeAttribute("target"); book.textContent = "Book appointment"; book.setAttribute("aria-label", "Book appointment, call PURE " + loc.name + " " + loc.phone); }
    show("s-result");
    if (celebrate) { confetti.rain(isBig(p) ? 160 : 90); sfx.win(isBig(p)); }
  }

  /* ---------- Save coupon as an image (drawn on canvas, no libraries) ---------- */
  var TIER = {
    gold:   { frame: "#D9B54A", frame2: "#F3DC8C", ink: "#8A6A12" },
    silver: { frame: "#B9BCC2", frame2: "#E6E8EC", ink: "#5E6168" },
    bronze: { frame: "#B5773F", frame2: "#E2A974", ink: "#7A4A1E" },
    ivory:  { frame: "#A68F69", frame2: "#C4AF8C", ink: "#8A7650" }
  };
  function loadImg(src) {
    return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; });
  }
  function fitText(ctx, text, maxW, size, font) {
    do { ctx.font = font.replace("{s}", size + "px"); size -= 2; } while (ctx.measureText(text).width > maxW && size > 10);
  }
  function drawCoupon() {
    var p = state.prize, cl = state.claim, loc = state.loc, t = TIER[p.tier] || TIER.ivory;
    var W = 1080, H = 1500, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var x = cv.getContext("2d"), disp = "Cormorant Garamond, Georgia, serif", body = "Overpass, Helvetica Neue, Arial, sans-serif";
    var mono = "ui-monospace, SF Mono, Menlo, Consolas, monospace";
    return Promise.all([loadImg("assets/logo-reverse.webp"), loadImg("assets/logo-dark.webp"), document.fonts ? document.fonts.ready : null]).then(function (imgs) {
      x.fillStyle = "#0F0F10"; x.fillRect(0, 0, W, H);
      var g = x.createRadialGradient(W / 2, 420, 50, W / 2, 420, 700); g.addColorStop(0, "rgba(166,143,105,.28)"); g.addColorStop(1, "rgba(15,15,16,0)");
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.textAlign = "center"; x.textBaseline = "alphabetic";
      if (imgs[0]) x.drawImage(imgs[0], W / 2 - 170, 60, 340, 118);
      x.fillStyle = "#B49F7E"; x.font = "600 26px " + body; x.letterSpacing = "6px";
      x.fillText((C.campaign.eyebrow + " VIP").toUpperCase(), W / 2, 238);
      // coupon card
      var cx = 90, cy = 280, cw = W - 180, ch = 560;
      x.fillStyle = t.frame; x.fillRect(cx, cy, cw, ch);
      x.fillStyle = "#F4F0E8"; x.fillRect(cx + 18, cy + 18, cw - 36, ch - 36);
      x.strokeStyle = t.frame2; x.lineWidth = 3; x.strokeRect(cx + 36, cy + 36, cw - 72, ch - 72);
      if (imgs[1]) x.drawImage(imgs[1], W / 2 - 110, cy + 70, 220, 76);
      x.fillStyle = t.ink; x.font = "600 26px " + body; x.fillText(p.tag.toUpperCase(), W / 2, cy + 200);
      x.letterSpacing = "0px"; x.fillStyle = t.ink; fitText(x, p.main, cw - 140, 150, "400 {s} " + disp); x.fillText(p.main, W / 2, cy + 340);
      x.fillStyle = t.frame; x.fillRect(W / 2 - 220, cy + 378, 440, 2);
      x.fillStyle = "#1a1a1a"; fitText(x, p.sub, cw - 140, 58, "400 {s} " + disp); x.fillText(p.sub, W / 2, cy + 450);
      x.fillStyle = t.ink; x.font = "500 20px " + body; x.letterSpacing = "5px"; x.fillText("EARLY ACCESS · PURE MEDICAL SPA", W / 2, cy + ch - 62);
      // instruction
      x.letterSpacing = "0px"; x.fillStyle = "#F3F2F0"; x.font = "400 40px " + disp;
      var how = C.campaign.howToRedeem, words = how.split(" "), line = "", lines = [];
      words.forEach(function (w) { var test = line ? line + " " + w : w; if (x.measureText(test).width > W - 200) { lines.push(line); line = w; } else line = test; });
      lines.push(line); lines.forEach(function (l, i) { x.fillText(l, W / 2, 920 + i * 50); });
      // zenoti code box
      var by = 920 + lines.length * 50 + 20;
      x.strokeStyle = "#A68F69"; x.lineWidth = 2; x.strokeRect(90, by, W - 180, 330);
      x.fillStyle = "#C4AF8C"; x.font = "600 22px " + body; x.letterSpacing = "5px"; x.fillText("SHOW THIS CODE AT CHECK IN", W / 2, by + 52);
      x.fillStyle = "#F4F0E8"; x.fillRect(130, by + 76, W - 260, 120);
      x.letterSpacing = "4px"; x.fillStyle = "#111"; fitText(x, zenotiCode(), W - 320, 72, "700 {s} " + mono); x.fillText(zenotiCode(), W / 2, by + 160);
      x.letterSpacing = "3px"; x.font = "500 18px " + body; x.fillStyle = "rgba(243,242,240,.6)";
      var cols = [["GUEST", cl.name], ["GAME CODE", prettyCode()], ["LOCATION", "PURE " + loc.name]];
      cols.forEach(function (c, i) {
        var cxx = 90 + (W - 180) / 6 * (1 + 2 * i);
        x.font = "500 18px " + body; x.fillStyle = "rgba(243,242,240,.6)"; x.letterSpacing = "3px"; x.fillText(c[0], cxx, by + 248);
        x.letterSpacing = "0px"; x.fillStyle = "#F3F2F0"; fitText(x, c[1], (W - 180) / 3 - 20, 30, "400 {s} " + body); x.fillText(c[1], cxx, by + 290);
      });
      x.letterSpacing = "0px"; x.fillStyle = "rgba(243,242,240,.6)"; x.font = "300 24px " + body;
      x.fillText((p.expiry || C.campaign.couponExpiry) + ". " + C.campaign.couponFine, W / 2, H - 70);
      x.fillText(loc.address + "  " + loc.phone, W / 2, H - 34);
      return cv;
    });
  }
  $("saveBtn").addEventListener("click", function () {
    var note = $("saveNote"), btn = this;
    btn.disabled = true; note.textContent = "Preparing your coupon";
    drawCoupon().then(function (cv) {
      return new Promise(function (res) { cv.toBlob(function (b) { res({ cv: cv, blob: b }); }, "image/png"); });
    }).then(function (r) {
      var name = "PURE-coupon-" + state.code + ".png";
      var file = null;
      try { file = new File([r.blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
        return navigator.share({ files: [file], title: "My PURE coupon" }).then(function () { note.textContent = "Saved. Choose Save Image to keep it in your photos."; }, function () { note.textContent = ""; });
      }
      var url = URL.createObjectURL(r.blob), a = document.createElement("a");
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      note.textContent = "Coupon saved to your downloads. A screenshot of this screen works too.";
    }).catch(function () {
      note.textContent = "Take a screenshot of this screen to save your coupon.";
    }).then(function () { btn.disabled = false; });
  });
  $("fbShare").href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(C.links.shareUrl);
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      try { var t = document.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); res(); } catch (e) { rej(e); }
    });
  }
  $("shareBtn").addEventListener("click", function () {
    var note = $("shareNote"), data = { title: "PURE Medical Spa prize bowl", text: C.links.shareText, url: C.links.shareUrl };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    copy(C.links.shareText + " " + C.links.shareUrl).then(function () { note.textContent = "Link copied. Paste it anywhere you like."; }, function () { note.textContent = C.links.shareUrl; });
  });
  $("igShare").addEventListener("click", function () {
    var note = $("shareNote");
    copy(C.links.shareText + " @puremedicalspaidaho").then(function () {
      note.textContent = "Caption copied. Screenshot your coupon, post it to your story and tag @puremedicalspaidaho.";
    }, function () { note.textContent = "Screenshot your coupon, post it to your story and tag @puremedicalspaidaho."; });
    window.open(C.links.instagram, "_blank", "noopener");
  });
  $("referBtn").href = "sms:?&body=" + encodeURIComponent(C.links.referralSms);

  /* ---------- Invalid / missing code ---------- */
  function showInvalid(kind, raw) {
    $("invLead").textContent = kind === "missing"
      ? "Your personal link is in the message we sent you. Have your code handy? Enter it below."
      : "We couldn't find that code. Check the link in your text from PURE, or call your location and we'll sort it out.";
    if (raw) $("f-code").value = raw;
    show("s-invalid");
  }
  $("codeForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var raw = $("f-code").value, input = $("f-code");
    if (window.PURE_LOOKUP.normalize(raw).length < 9) { setErr("code", "Codes are 9 letters and numbers, like MER 7K4QXP.", input); input.focus(); return; }
    setErr("code", "Checking", null);
    resolve(raw, true);
  });

  /* ---------- Boot ---------- */
  function readCode() {
    var q = "";
    try { q = new URLSearchParams(location.search).get("c") || ""; } catch (e) {}
    if (!q && location.hash) { var m = location.hash.match(/c=([A-Za-z0-9 %-]+)/); if (m) q = decodeURIComponent(m[1]); }
    return q;
  }
  function resolve(raw, fromForm) {
    return window.PURE_LOOKUP.lookup(raw).then(function (hit) {
      if (!hit || !prizeById[hit.prizeId]) {
        if (fromForm) { setErr("code", "That code didn't match. Check your text or call us.", $("f-code")); $("f-code").focus(); }
        else showInvalid("invalid", raw);
        return;
      }
      setErr("code", "", $("f-code"));
      if (fromForm) { try { history.replaceState(null, "", "?c=" + hit.code); } catch (e) {} }
      state.code = hit.code; state.voucher = hit.voucher || ""; state.prize = prizeById[hit.prizeId]; state.loc = locByPrefix[hit.code.slice(0, 3)] || C.locations[0];
      var saved = store.get(KEY(hit.code)) || {};
      state.drawn = !!saved.drawn; state.claim = saved.claim || null;
      if (state.claim) {
        if (!state.claim.sent) send(payloadFor(state.claim)).then(function () { state.claim.sent = true; save(); }, function () {});
        renderResult(false);
      } else if (state.drawn) {
        show("s-draw"); setupBowl();
      } else {
        startIntro();
      }
    }).catch(function () { showInvalid("invalid", raw); });
  }
  var code = readCode();
  if (!code) showInvalid("missing");
  else resolve(code, false);
})();
