/* ==========================================================================
   Graphic design page (projects/project-03.html): categories + carousels
   --------------------------------------------------------------------------
   Categories (#logos, #lettering, #illustrations) follow one another on the
   page; links in each carousel's top row jump between them. Scrolling on
   after a carousel's last piece leads into the next.

   Carousels (.reel) are pinned: the carousel's wrap is one screen tall plus
   one --step of page scroll per extra piece, the stage inside it sticks to
   the screen, and the page scroll slides the row (the track is moved with a
   transform). So scrolling down walks through the pieces, and after the last
   one the page carries on. Everything else is turned into page scroll too,
   so there is only one position to keep in step. While the stage is pinned,
   one wheel click (or one trackpad flick) moves exactly one piece: GSAP
   glides the page to that piece's spot and the arriving piece jumps in. On
   the first piece scrolling up, or the last scrolling down, the wheel is
   left alone so the page scrolls on. Touch scrolling stays native and
   glides to the nearest piece when it stops. The rest:
     - sideways trackpad / shift+wheel and sideways touch swipes scroll the page
     - the arrow buttons, ← → Home End and clicking a side piece scroll the
       page to that piece's spot
   Each piece gets --f (1 in the middle, 0 one step away or further); the CSS
   turns that into the sharp middle / small blurred sides. Carousel pieces
   do not open full size (only each category's opening piece does); clicking
   a side piece brings it to the middle. Without JS the CSS shows every
   category and each carousel is a plain swipeable strip.
   ========================================================================== */
(function () {
  "use strict";

  var showcase = document.querySelector(".design-gallery");
  if (!showcase) return;

  var root = document.documentElement;
  var header = document.querySelector(".site-header");
  var slice = function (list) { return Array.prototype.slice.call(list); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var behavior = function () { return reduceMotion.matches ? "auto" : "smooth"; };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
  var headerH = function () {
    return parseFloat(getComputedStyle(root).getPropertyValue("--header-h")) || (header ? header.offsetHeight : 0);
  };

  showcase.classList.add("design-gallery--live");

  // Settling: when scrolling stops inside a carousel between two pieces, the
  // page glides to the nearest one. Paused while a sideways wheel or swipe is
  // moving the page, so it does not fight it.
  var snapPausedUntil = 0;
  var pauseSnap = function (ms) { snapPausedUntil = Date.now() + (ms || 60000); };
  var resumeSnap = function () { snapPausedUntil = 0; };

  // Page glide: GSAP tweens the scroll position ("instant", so the page's CSS
  // smooth scrolling does not add its own easing on top).
  var hasGsap = !!window.gsap;
  var animate = function () { return hasGsap && !reduceMotion.matches; };
  var glide = null;
  var glideTo = function (y, done) {
    // A new target mid-glide carries on at speed (ease-out only), instead of
    // stopping and starting again.
    var moving = !!glide;
    if (glide) { glide.kill(); glide = null; }
    if (!animate()) { window.scrollTo({ top: y, behavior: "instant" }); if (done) done(); return; }
    var o = { y: window.scrollY };
    glide = gsap.to(o, {
      y: y,
      duration: moving ? 1.1 : 1.35,
      ease: moving ? "power2.out" : "power2.inOut",
      onUpdate: function () { window.scrollTo({ top: o.y, behavior: "instant" }); },
      onComplete: function () { glide = null; if (done) done(); }
    });
  };
  var stopGlide = function () { if (glide) { glide.kill(); glide = null; } };
  // A finger or the scrollbar takes over from a running glide.
  window.addEventListener("touchstart", stopGlide, { passive: true });
  window.addEventListener("mousedown", function (e) { if (e.target === root) stopGlide(); });

  /* A logo with a dark-theme copy (data-full-dark): the full-size view opens
     the copy that suits the theme. Runs before main.js reads the link. */
  var isDark = function () {
    var t = root.getAttribute("data-theme");
    return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  };
  var pickFullImage = function (link) {
    if (!link || !link.hasAttribute("data-full-dark")) return;
    if (!link.hasAttribute("data-full-light")) link.setAttribute("data-full-light", link.getAttribute("href"));
    link.setAttribute("href", link.getAttribute(isDark() ? "data-full-dark" : "data-full-light"));
  };
  showcase.addEventListener("click", function (e) {
    var link = e.target.closest(".cat__feature-link");
    if (link) pickFullImage(link);
  }, true);

  /* -------------------- Opening piece: draws itself ----------------------- */
  /* A link with data-draw="letters.svg" data-draw-base="picture.webp" gets
     the two laid exactly over its still image, and when it comes into view
     the piece builds up with GSAP. For Pyramide: the pyramid (the picture,
     exactly as exported, with the letters cut out) fades in and grows a
     little as one piece; each letter traces its outline, then fills in with
     its colours and jumps into place. The SVG marks the letter layers with
     classes (part-shadow, part-face, part-tint). data-draw-play="wizard"
     picks another build-up (playWizard). The drawing stays hidden until it
     plays, so a piece further down the page is blank until it comes into
     view. If anything fails, the still shows. */
  var drawFail = function () {
    root.classList.remove("draw-on");
    slice(showcase.querySelectorAll(".draw-layer")).forEach(function (l) { l.remove(); });
    slice(showcase.querySelectorAll("[data-draw] > img")).forEach(function (i) { i.style.opacity = ""; });
  };
  var players = { wizard: playWizard, setup: playSetup, west: playWest, peace: playPeace };
  var drawLinks = slice(showcase.querySelectorAll("[data-draw]"));
  if (drawLinks.length && (!animate() || !window.fetch || !("IntersectionObserver" in window))) drawFail();
  else drawLinks.forEach(function (link) {
    // the still that is showing (a piece can have a light and a dark copy)
    var still = function () {
      return slice(link.querySelectorAll("img")).filter(function (i) { return i.offsetWidth; })[0] || link.querySelector("img");
    };
    var failsafe = setTimeout(drawFail, 4000);       // drawing not ready by then: show the still

    var ready = fetch(link.getAttribute("data-draw"))
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (text) {
        var layer = document.createElement("span");
        layer.className = "draw-layer";
        layer.setAttribute("aria-hidden", "true");
        layer.innerHTML = text;
        var svg = layer.querySelector("svg");
        if (!svg) throw new Error("no svg");
        svg.setAttribute("focusable", "false");
        // the picture part goes under the letters, filling the same viewBox
        var baseUrl = link.getAttribute("data-draw-base");
        if (baseUrl) {
          var vb = svg.viewBox.baseVal;
          var pic = document.createElementNS("http://www.w3.org/2000/svg", "image");
          pic.setAttribute("href", baseUrl);
          pic.setAttribute("x", vb.x); pic.setAttribute("y", vb.y);
          pic.setAttribute("width", vb.width); pic.setAttribute("height", vb.height);
          pic.setAttribute("class", "part-base");
          svg.insertBefore(pic, svg.firstChild.nextSibling && svg.firstChild.tagName === "defs" ? svg.firstChild.nextSibling : svg.firstChild);
        }
        layer.style.visibility = "hidden";             // shown when it plays
        link.appendChild(layer);
        var place = function () {
          var img = still();
          layer.style.left = img.offsetLeft + "px";
          layer.style.top = img.offsetTop + "px";
          layer.style.width = img.offsetWidth + "px";
          layer.style.height = img.offsetHeight + "px";
        };
        place();
        window.addEventListener("resize", place);
        slice(link.querySelectorAll("img")).forEach(function (img) { if (!img.complete) img.addEventListener("load", place); });
        // the theme switch swaps which copy shows
        new MutationObserver(place).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
        clearTimeout(failsafe);
        return svg;
      });

    var play = players[link.getAttribute("data-draw-play")] || playPyramide;
    // A carousel piece waits until it is the middle one (not a blurred side piece).
    var item = link.closest(".reel__item");
    var started = false, seen = false, mo = null;
    var start = function () {
      if (started || !seen || (item && !item.classList.contains("is-active"))) return;
      started = true;
      io.disconnect();
      if (mo) mo.disconnect();
      ready.then(function (svg) { svg.parentNode.style.visibility = ""; play(svg); }).catch(drawFail);
    };
    var io = new IntersectionObserver(function (entries) {
      seen = entries[0].isIntersecting;
      start();
    }, { threshold: 0.7 });
    io.observe(link);
    if (item) {
      mo = new MutationObserver(start);
      mo.observe(item, { attributes: true, attributeFilter: ["class"] });
    }
    ready.catch(drawFail);
  });

  function playPyramide(svg) {
    var part = function (name) { return svg.querySelector('[class*="part-' + name + '"]'); };
    var base = part("base");
    var shadow = part("shadow"), face = part("face"), tint = part("tint");
    if (!base || !shadow || !face || !tint) { drawFail(); return; }
    var tintSets = slice(tint.querySelectorAll("g")).filter(function (g) { return g.querySelector("path") && !g.querySelector("g"); });
    var faces = slice(face.children);

    // Outline of each letter, traced in the page's text colour, on top of its face
    var vb = svg.viewBox.baseVal;
    var unit = vb.width / (svg.getBoundingClientRect().width || vb.width);   // SVG units per screen px
    var outlines = faces.map(function (p) {
      var o = p.cloneNode(false);
      o.removeAttribute("class");
      o.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:" + (1.4 * unit).toFixed(3) + ";stroke-linejoin:round");
      p.parentNode.appendChild(o);
      var len = o.getTotalLength();
      o.style.strokeDasharray = len;
      o.style.strokeDashoffset = len;
      return o;
    });
    var letter = function (k) {
      return [shadow.children[k], faces[k]].concat(tintSets.map(function (g) { return g.children[k]; })).filter(Boolean);
    };
    var fills = [];
    for (var k = 0; k < faces.length; k++) fills = fills.concat(letter(k));

    gsap.set(base, { opacity: 0, scale: 0.94, transformOrigin: "50% 50%" });
    gsap.set(fills, { opacity: 0 });
    hideStill(svg);     // the drawing covers the still from now on (html.draw-on stays for pieces further down)

    var after = pyramidLean(svg, base);
    var tl = gsap.timeline({ delay: 0.15, onComplete: function () { outlines.forEach(function (o) { o.remove(); }); after.start(); } });
    // 1. the pyramid appears slowly, as one piece (no distortion)
    tl.to(base, { opacity: 1, scale: 1, duration: 1.8, ease: "power2.out" }, 0);
    // 2. the letters draw their outlines
    tl.to(outlines, { strokeDashoffset: 0, duration: 1.1, ease: "power1.inOut", stagger: 0.12 }, 0.6);
    // 3. each letter fills in and jumps into place; its outline fades
    for (var n = 0; n < faces.length; n++) {
      var at = 1.9 + n * 0.09;
      tl.fromTo(letter(n), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.75, ease: "back.out(2.4)" }, at);
      tl.to(outlines[n], { opacity: 0, duration: 0.45, ease: "power1.out" }, at + 0.15);
    }
  }

  /* Pyramide, after it has drawn itself: the ten triangles lift gently apart
     into a shallow pyramid that leans towards the pointer, and the word leans
     a little less in front of it. With no pointer it sways very slowly. On
     touch: a sideways drag.
     The triangles are cut from pyramide-rings.webp (the original file's, whole,
     without the letters on top). They are drawn once; after that only two CSS
     transforms change. If the picture fails, the finished drawing stays. */
  function pyramidLean(svg, base) {
    // each ring, base to tip: x, y, width, height in the SVG, then in the sheet
    var RINGS = [
      [588.13, 540.86, 452.4, 409.2, 0, 0, 1267, 1146],
      [631.11, 569.5, 366.44, 351.91, 1271, 0, 1099, 1056],
      [665.93, 594.13, 296.82, 302.64, 0, 1150, 1009, 1029],
      [694.13, 615.31, 240.42, 260.27, 1013, 1150, 914, 989],
      [716.97, 633.53, 194.74, 223.84, 1931, 1150, 818, 940],
      [735.47, 649.19, 157.74, 192.5, 0, 2183, 726, 885],
      [750.46, 662.66, 127.77, 165.55, 730, 2183, 639, 828],
      [762.6, 674.25, 103.49, 142.37, 1373, 2183, 569, 783],
      [772.43, 684.22, 83.83, 122.44, 1946, 2183, 503, 735],
      [780.4, 692.78, 67.9, 105.3, 0, 3072, 407, 632]
    ];
    var HEIGHT = 0.5;                            // base to point, share of the piece's width
    var TILT = { x: 13, y: 17 };                 // the most it leans, degrees

    var link = svg.closest("[data-draw]"), layer = svg.parentNode, vb = svg.viewBox.baseVal;
    var axis = { x: (814.35 - vb.x) / vb.width, y: (745.45 - vb.y) / vb.height };   // the middle every ring shares
    var origin = axis.x * 100 + "% " + axis.y * 100 + "%";
    var stage = document.createElement("span"), pile = document.createElement("span");
    stage.className = "pyr-stage";
    pile.className = "pyr-pile";
    stage.style.perspectiveOrigin = pile.style.transformOrigin = svg.style.transformOrigin = origin;
    stage.appendChild(pile);

    var ready = false, wanted = false, sheet = new Image();
    sheet.onload = function () { ready = true; if (wanted) begin(); };
    sheet.src = link.getAttribute("data-draw-base").replace("pyramide-tri", "pyramide-rings");

    var dpr = Math.min(2, window.devicePixelRatio || 1), lift = { v: 0 }, cssW = 0;
    var begin = function () {
      var rings = RINGS.map(function (r) {
        var c = document.createElement("canvas"), k = layer.offsetWidth / vb.width * dpr * 1.2;
        c.width = Math.min(r[6], Math.ceil(r[2] * k));
        c.height = Math.min(r[7], Math.ceil(r[3] * k));
        var x = c.getContext("2d");
        x.imageSmoothingQuality = "high";
        x.drawImage(sheet, r[4], r[5], r[6], r[7], 0, 0, c.width, c.height);
        c.style.cssText = "left:" + (r[0] - vb.x) / vb.width * 100 + "%;top:" + (r[1] - vb.y) / vb.height * 100 +
          "%;width:" + r[2] / vb.width * 100 + "%;height:" + r[3] / vb.height * 100 + "%";
        pile.appendChild(c);
        return c;
      });
      // a true pyramid: the narrower the ring, the higher it sits
      var spread = function () {
        cssW = layer.offsetWidth;
        stage.style.perspective = cssW * 2.8 + "px";
        rings.forEach(function (c, i) {
          c.style.transform = "translateZ(" + ((1 - RINGS[i][2] / RINGS[0][2]) - 0.3) * HEIGHT * cssW * lift.v + "px)";
        });
      };
      spread();
      layer.insertBefore(stage, svg);
      svg.style.position = "relative";
      svg.style.willChange = "transform";
      gsap.set(base, { opacity: 0 });            // the same triangles, now the ten separate ones
      gsap.to(lift, { v: 1, duration: 2, ease: "power2.inOut", onUpdate: spread });

      var on = false, px = 0, py = 0, t = 0, running = false, lean = { x: 0, y: 0 };
      var limit = gsap.utils.clamp(-1, 1);
      var tick = function (time, delta) {
        delta = Math.min(delta, 60);
        t += delta / 1000;
        if (layer.offsetWidth !== cssW) spread();
        var nx = 0.35 * Math.sin(t * 0.5), ny = -0.3 * Math.cos(t * 0.5);
        if (on) {
          var b = layer.getBoundingClientRect();
          nx = limit((px - b.left - axis.x * b.width) / (b.width * 0.7));
          ny = limit((py - b.top - axis.y * b.height) / (b.height * 0.6));
        }
        var soft = 1 - Math.exp(-delta / 380);   // eases after the pointer, never overshoots
        lean.x += (nx * lift.v - lean.x) * soft;
        lean.y += (ny * lift.v - lean.y) * soft;
        pile.style.transform = "rotateX(" + (-lean.y * TILT.x).toFixed(3) + "deg) rotateY(" + (lean.x * TILT.y).toFixed(3) + "deg)";
        svg.style.transform = "perspective(" + cssW * 2.8 + "px) translate(" + (lean.x * cssW * 0.018).toFixed(2) + "px," + (lean.y * cssW * 0.014).toFixed(2) +
          "px) rotateX(" + (-lean.y * 5).toFixed(3) + "deg) rotateY(" + (lean.x * 7).toFixed(3) + "deg)";
      };
      link.addEventListener("pointermove", function (e) { on = true; px = e.clientX; py = e.clientY; });
      link.addEventListener("pointerleave", function () { on = false; });
      link.addEventListener("pointercancel", function () { on = false; });
      new IntersectionObserver(function (entries) {        // rests while off screen
        var seen = entries[entries.length - 1].isIntersecting;
        if (seen === running) return;
        running = seen;
        if (seen) gsap.ticker.add(tick); else gsap.ticker.remove(tick);
      }).observe(link);
    };
    return { start: function () { wanted = true; if (ready) begin(); } };
  }

  /* WIZaRD: the letters fall in from above one by one (in the order they
     overlap) and land with a small squash; then each letter's block shadow
     slides out from behind it. The SVG has two groups with one sub-group
     per letter in the same order: the shadow (an exact copy of the letters,
     moved up and right) and the letters. The shadow takes the colour of
     .wz-shadow (black, white in the dark theme, like the still). */
  function playWizard(svg) {
    var groups = slice(svg.children).filter(function (n) { return n.tagName === "g"; });
    if (groups.length < 2) { drawFail(); return; }
    var shadowG = groups[0], faceG = groups[1];
    var sKids = slice(shadowG.children), fKids = slice(faceG.children);
    var sLetters = sKids.filter(function (n) { return n.tagName === "g"; });
    var fLetters = fKids.filter(function (n) { return n.tagName === "g"; });
    if (!fLetters.length || sLetters.length !== fLetters.length) { drawFail(); return; }

    shadowG.setAttribute("class", "wz-shadow");
    shadowG.style.fill = "currentColor";
    slice(shadowG.querySelectorAll("*")).forEach(function (el) { if (el.style.stroke) el.style.stroke = "currentColor"; });

    // Loose bits outside the letter groups go with the letter they sit in.
    var box = function (el) { var b = el.getBBox(); return { x: b.x, y: b.y, r: b.x + b.width, b: b.y + b.height, a: b.width * b.height }; };
    var fBoxes = fLetters.map(box), sBoxes = sLetters.map(box);
    var owner = function (el, boxes) {
      var b = box(el), cx = (b.x + b.r) / 2, cy = (b.y + b.b) / 2, best = 0, area = Infinity;
      boxes.forEach(function (o, i) { if (cx >= o.x && cx <= o.r && cy >= o.y && cy <= o.b && o.a < area) { best = i; area = o.a; } });
      return best;
    };
    var faces = fLetters.map(function (g) { return [g]; });
    var shadows = sLetters.map(function (g) { return [g]; });
    fKids.forEach(function (el) { if (el.tagName !== "g") faces[owner(el, fBoxes)].push(el); });
    sKids.forEach(function (el) { if (el.tagName !== "g") shadows[owner(el, sBoxes)].push(el); });

    var vb = svg.viewBox.baseVal;
    var n = faces.length;
    var fall = 0.6, gap = 0.15;
    var tl = gsap.timeline({ delay: 0.15 });
    hideStill(svg);
    for (var k = 0; k < n; k++) {
      var at = k * gap;
      // shadow k sits exactly behind its letter until the end
      var dx = sBoxes[k].x - fBoxes[k].x, dy = sBoxes[k].y - fBoxes[k].y;
      gsap.set(shadows[k], { x: -dx, y: -dy, opacity: 0 });
      // fall from just above the piece, fading in on the way
      tl.fromTo(faces[k], { y: -(fBoxes[k].b - vb.y) * 0.75, opacity: 0 },
        { y: 0, opacity: 1, duration: fall, ease: "power3.in", immediateRender: true }, at);
      // land: a little squash on the ground (around the letter's bottom centre), then back up
      gsap.set(faces[k], { svgOrigin: ((fBoxes[k].x + fBoxes[k].r) / 2) + " " + fBoxes[k].b });
      tl.to(faces[k], { scaleX: 1.05, scaleY: 0.9, duration: 0.09, ease: "power1.out" }, at + fall);
      tl.to(faces[k], { scaleX: 1, scaleY: 1, duration: 0.5, ease: "back.out(3)" }, at + fall + 0.09);
    }
    // then the shadows slide out, letter by letter
    var shadowAt = (n - 1) * gap + fall + 0.45;
    shadows.forEach(function (s, k) {
      tl.set(s, { opacity: 1 }, shadowAt + k * 0.06);
      tl.to(s, { x: 0, y: 0, duration: 0.7, ease: "power3.out" }, shadowAt + k * 0.06);
    });
  }

  /* Setup (Lettering): all the outlines fade in together, slowly. Then the
     chrome (the picture, exactly as exported) fills them from left to right
     behind a soft edge, and the outlines dissolve just where it arrives, so
     the piece ends exactly as the still. Then it gains some depth: the word
     becomes the front of a short stack of copies. The word turns a little
     towards the pointer and the stack leans away from it (on touch: a
     sideways drag). With no pointer it sways by itself. The SVG holds the
     outlines (part-lines); the picture is data-draw-base. Once filled, two
     canvases take over from the SVG: the stack, and the chrome on top of it,
     which is drawn once. */
  function playSetup(svg) {
    var NS = "http://www.w3.org/2000/svg";
    var base = svg.querySelector(".part-base");
    var lines = svg.querySelector(".part-lines");
    var back = document.createElement("canvas"), ctx = back.getContext("2d");      // the stack behind it
    var front = document.createElement("canvas"), fctx = front.getContext("2d");   // the chrome
    if (!base || !lines || !ctx || !fctx || !window.Path2D) { drawFail(); return; }
    var link = svg.closest("[data-draw]"), layer = svg.parentNode;
    var vb = svg.viewBox.baseVal;
    var picture = new Image();
    picture.src = base.getAttribute("href");

    // Two masks that are each other's opposite: one for the chrome, one for
    // the outlines. The sliding rect is four times the piece's width, so it
    // covers the whole piece from start to stop: anything outside it would be
    // cut off.
    var id = "setup" + Math.round(Math.random() * 1e6);
    var maskFor = function (name, shown, hidden) {
      return '<linearGradient id="' + id + name + 'g"><stop offset="0.45" stop-color="' + shown + '"/><stop offset="0.55" stop-color="' + hidden + '"/></linearGradient>' +
        '<mask id="' + id + name + '" maskUnits="userSpaceOnUse" x="' + vb.x + '" y="' + vb.y + '" width="' + vb.width + '" height="' + vb.height + '">' +
        '<rect y="' + vb.y + '" width="' + vb.width * 4 + '" height="' + vb.height + '" fill="url(#' + id + name + 'g)"/></mask>';
    };
    var defs = document.createElementNS(NS, "defs");
    defs.innerHTML = maskFor("chrome", "#fff", "#000") + maskFor("lines", "#000", "#fff");
    svg.insertBefore(defs, svg.firstChild);
    var wash = slice(defs.querySelectorAll("rect"));
    base.setAttribute("mask", "url(#" + id + "chrome)");
    lines.setAttribute("mask", "url(#" + id + "lines)");

    // drawn in the page's text colour, like Pyramide's outlines
    lines.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:1.1px;stroke-linejoin:round;stroke-linecap:round");
    slice(lines.children).forEach(function (el) { el.setAttribute("vector-effect", "non-scaling-stroke"); });
    gsap.set(wash, { attr: { x: vb.x - vb.width * 2.2 } });
    gsap.set(lines, { opacity: 0 });

    hideStill(svg);
    // The 3D part gets ready while the intro plays, and starts after it.
    var filled = false, start = null;
    (picture.decode ? picture.decode() : Promise.resolve()).then(deep).catch(function () {});   // can't be made: it stays a picture
    gsap.timeline({
      delay: 0.15,
      onComplete: function () {
        base.removeAttribute("mask");
        lines.remove();
        filled = true;
        if (start) start();
      }
    })
      .to(lines, { opacity: 1, duration: 1.8, ease: "sine.inOut" }, 0)
      .to(wash, { attr: { x: vb.x - vb.width * 0.8 }, duration: 1.3, ease: "sine.inOut" }, 1);   // starts before the outlines are fully in

    function deep() {
      var COPIES = 14, TINTS = 7, ROOM = 0.16;   // ROOM: canvas margin round the word, share of its width
      var END = 0.8;                             // size of the farthest copy
      var MOST = 1500;                           // the stack is never drawn wider than this many pixels
      var outline = new Path2D();
      slice(lines.querySelectorAll("path")).forEach(function (p) { outline.addPath(new Path2D(p.getAttribute("d"))); });
      back.className = front.className = "draw-stack";
      layer.appendChild(back);
      layer.appendChild(front);

      // Slow machines: first every other copy, then a coarser stack. The
      // chrome itself always stays sharp.
      var stride = 1, coarse = 1;
      var sprites = [], shown = false, cssW = 0, reach = { x: 0, y: 0 }, limit = { x: 0, y: 0 }, jobs = [];
      var work = function () { if (jobs.length) jobs.shift()(); else gsap.ticker.remove(work); };
      // `gently`: one sheet per frame, so nothing stutters
      var build = function (gently) {
        var w = layer.offsetWidth, h = layer.offsetHeight;
        if (!w) return;
        cssW = w;
        var room = w * ROOM, dpr = Math.min(2, window.devicePixelRatio || 1);
        [[back, Math.min(1.5, dpr, MOST / (w + room * 2)) * coarse], [front, dpr]].forEach(function (a) {
          var c = a[0];
          c.width = Math.round((w + room * 2) * a[1]);
          c.height = Math.round((h + room * 2) * a[1]);
          c.scale = a[1] * w / vb.width;         // its pixels per SVG unit
          c.style.cssText = "left:" + -room + "px;top:" + -room + "px;width:" + (w + room * 2) + "px;height:" + (h + room * 2) + "px";
        });
        // the chrome is drawn here, once; the moving parts never touch it
        var cw = vb.width * front.scale, ch = vb.height * front.scale;
        fctx.imageSmoothingQuality = "high";
        fctx.drawImage(picture, (front.width - cw) / 2, (front.height - ch) / 2, cw, ch);
        front.style.visibility = shown ? "" : "hidden";      // not over the intro
        // The stack's far end aims for `reach`. No copy may pass `limit`
        // (from the middle): sideways the canvas edge, up and down the piece's
        // own box, so it never runs over the caption.
        var unit = vb.width / w;
        limit.x = vb.width * (0.5 + ROOM) - 8;
        limit.y = Math.min(vb.height / 2 + vb.width * ROOM - 8, (link.offsetHeight / 2 * unit - 24) * 0.86);   // 0.86: the tilt enlarges it
        reach.x = vb.width * 0.15;
        reach.y = Math.max(vb.height * 0.1, Math.min(vb.width * 0.12, limit.y - vb.height * END / 2));
        var css = getComputedStyle(layer);
        var get = function (name) { return css.getPropertyValue("--setup-" + name).trim(); };
        var tint = gsap.utils.interpolate([get("near"), get("mid"), get("deep"), get("far")]);
        var sheet = function (scale, draw) {
          var c = document.createElement("canvas"), x = c.getContext("2d");
          c.width = Math.ceil(vb.width * scale); c.height = Math.ceil(vb.height * scale);
          draw(x, c);
          return c;
        };
        // The outline is slow to draw, so it is drawn twice only (body and line);
        // each colour is then a quick tint of those two.
        var body = null, edge = null;
        var traced = function (draw) {
          return sheet(back.scale, function (x) {
            x.scale(back.scale, back.scale);
            x.translate(-vb.x, -vb.y);
            x.lineJoin = "round";
            draw(x);
          });
        };
        var layerIn = function (colour) {
          return sheet(back.scale, function (x, c) {
            x.drawImage(body, 0, 0);
            x.globalCompositeOperation = "source-in";
            x.fillStyle = colour;
            x.fillRect(0, 0, c.width, c.height);
            x.globalCompositeOperation = "source-over";
            x.drawImage(edge, 0, 0);
          });
        };
        jobs = [function () {
          body = traced(function (x) { x.lineWidth = 3; x.stroke(outline); x.fill(outline, "evenodd"); });   // a little fatter than the word
        }, function () {
          edge = traced(function (x) { x.strokeStyle = get("edge"); x.lineWidth = 1.2; x.stroke(outline); });
        }];
        for (var i = 0; i < TINTS; i++) (function (i) {
          jobs.push(function () { sprites[i] = layerIn(tint(i / (TINTS - 1))); });
        })(i);
        if (gently) gsap.ticker.add(work); else while (jobs.length) jobs.shift()();
      };
      build(true);
      var recolour = function () { requestAnimationFrame(function () { build(true); }); };
      new MutationObserver(recolour).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolour);

      var trail = makeTrail(COPIES, 0.013, 8);
      var tilt = { x: 0, y: 0 }, ramp = { v: 0 }, stir = 0;
      var on = false, px = 0, py = 0, t = 0, running = false, frames = 0, slow = 0, crawl = 0;
      var clamp = gsap.utils.clamp(-1, 1);

      // Slows a copy down near its limit, so it never hits it hard.
      var within = function (d, most) {
        most = Math.max(1, most);
        var a = Math.abs(d), free = most * 0.7;
        return a <= free ? d : (d < 0 ? -1 : 1) * (free + (most - free) * Math.tanh((a - free) / (most - free)));
      };
      var wave = function (seconds) { return Math.sin(t * 2 * Math.PI / seconds); };

      var tick = function (time, delta) {
        delta = Math.min(delta, 60);
        if (!layer.offsetWidth || !sprites[TINTS - 1]) return;
        if (coarse === 1 && ++frames > 6) {
          // of 20 frames, how many were slow: single hiccups don't count
          if (delta > 23) slow++;
          if (delta > 38) crawl++;
          if (frames === 26) {
            if (crawl > 11 || (slow > 11 && stride === 2)) { stride = 2; coarse = 0.5; build(); }
            else if (slow > 11) stride = 2;
            frames = slow = crawl = 0;
          }
        }
        t += delta / 1000;
        if (layer.offsetWidth !== cssW) build();
        var soft = 1 - Math.exp(-delta / 140), go = ramp.v;
        stir *= Math.exp(-delta / 700);

        // where the stack points (-1..1), and the word turning the other way
        var nx, ny;
        if (on) {
          var b = link.getBoundingClientRect();
          nx = clamp((px - b.left - b.width / 2) / (b.width * 0.42));
          ny = clamp((py - b.top - b.height / 2) / (b.height * 0.4));
          // right above the middle it would hide behind the word: keep it moving
          var calm = 1 - Math.min(1, Math.hypot(nx, ny) * 1.6);
          nx += calm * 0.5 * Math.sin(t * 0.9); ny += calm * 0.6 * Math.cos(t * 0.9);
        } else {
          nx = 0.8 * Math.sin(t * 0.7); ny = -0.8 * Math.cos(t * 0.7);
        }
        var push = 1 + stir * 0.25;
        trail.pull(-nx * reach.x * go * push, -ny * reach.y * go, go * (1 - END), delta);
        tilt.x += (-ny * 9 * go - tilt.x) * soft;
        tilt.y += (nx * 12 * go - tilt.y) * soft;
        var small = Math.max(0.5, Math.min(1, cssW / 896));
        gsap.set(layer, {
          transformPerspective: cssW * 1.25,
          rotationX: tilt.x, rotationY: tilt.y, rotation: go * 0.6 * wave(7.9),
          x: go * small * 10 * nx, y: go * small * (6 * ny + 4 * wave(5.1)),
          scale: 1 + go * 0.01 * wave(5.4)
        });

        trail.step(delta);

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, back.width, back.height);
        for (var i = COPIES; i > 0; i -= stride) {              // far ones first
          var k = i / COPIES, p = trail.at(i), s = 1 - p.depth * k;
          var img = sprites[Math.min(TINTS - 1, Math.floor(k * TINTS))];
          var x = within(p.x * k, limit.x - vb.width * s / 2), y = within(p.y * k, limit.y - vb.height * s / 2);
          ctx.setTransform(s, 0, 0, s, back.width / 2 + x * back.scale, back.height / 2 + y * back.scale);
          ctx.drawImage(img, -img.width / 2, -img.height / 2);
        }
        if (!shown) { shown = true; front.style.visibility = ""; svg.style.visibility = "hidden"; }      // the canvases take over
      };

      link.addEventListener("pointermove", function (e) {
        if (on) stir = Math.min(1.4, stir + Math.hypot(e.clientX - px, e.clientY - py) / 600);
        on = true; px = e.clientX; py = e.clientY;
      });
      link.addEventListener("pointerleave", function () { on = false; });
      link.addEventListener("pointercancel", function () { on = false; });
      start = function () {
        while (jobs.length) jobs.shift()();      // whatever is not ready yet
        gsap.to(ramp, { v: 1, duration: 0.5, ease: "power2.out" });
        layer.style.willChange = "transform";
        new IntersectionObserver(function (entries) {            // rests while off screen
          var seen = entries[entries.length - 1].isIntersecting;
          if (seen === running) return;
          running = seen;
          if (seen) gsap.ticker.add(tick); else gsap.ticker.remove(tick);
        }).observe(link);
      };
      if (filled) start();
    }
  }

  /* The trail behind Setup and West. `head` is how far the last copy reaches
     (x, y in SVG units) and how much the trail shrinks into the distance
     (depth). It is pulled about on a loose spring, and every copy reads it
     from a moment earlier than the one in front, so the trail whips. A lower
     `grip` makes the spring looser. */
  function makeTrail(copies, lag, grip) {
    var head = { x: 0, y: 0, depth: 0 }, past = [], now = 0, speed = { x: 0, y: 0 };
    return {
      head: head,
      pull: function (x, y, depth, delta) {
        // small steps, so it behaves the same at any frame rate
        for (var left = delta / 1000; left > 0; left -= 0.008) {
          var dt = Math.min(left, 0.008);
          speed.x += ((x - head.x) * 90 - speed.x * (grip || 10)) * dt;
          speed.y += ((y - head.y) * 90 - speed.y * (grip || 10)) * dt;
          head.x += speed.x * dt;
          head.y += speed.y * dt;
        }
        head.depth += (depth - head.depth) * (1 - Math.exp(-delta / 180));
      },
      step: function (delta) {
        now += delta / 1000;
        past.push(Object.assign({ t: now }, head));
        while (past.length > 2 && past[1].t < now - copies * lag - 0.1) past.shift();
      },
      at: function (copy) {
        var t = now - copy * lag;
        for (var i = past.length - 1; i > 0; i--) {
          var a = past[i - 1], b = past[i];
          if (a.t > t) continue;
          var k = b.t > a.t ? Math.min(1, (t - a.t) / (b.t - a.t)) : 1, mix = {};
          for (var key in b) mix[key] = a[key] + (b[key] - a[key]) * k;
          return mix;
        }
        return past[0] || head;
      }
    };
  }

  /* West (Lettering): the handstyle tag writes itself. Its outline traces
     (main stroke first, then the small marks) and fills, then a stack of
     outlined copies bursts out from behind it, like a graffiti 3D block.
     From then on it can be played with: the stack stretches away from the
     pointer, and because each copy follows a moment after the one in front,
     it whips and swirls (on touch: a sideways drag). With no pointer it
     swirls slowly by itself.
     The face is the SVG (.part-tag); the stack is a canvas under it, made of
     ready-drawn copies, so moving it is cheap. The colours are the export's:
     navy and cyan on light, white, blue and green on dark (--west-*). */
  function playWest(svg) {
    var face = svg.querySelector(".part-tag");
    var link = svg.closest("[data-draw]"), layer = svg.parentNode;
    var canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
    if (!face || !ctx || !window.Path2D) { drawFail(); return; }
    var vb = svg.viewBox.baseVal;
    var unit = vb.width / (svg.getBoundingClientRect().width || vb.width);   // SVG units per screen px
    var paths = slice(face.querySelectorAll("path"));

    paths.forEach(function (p) {
      var len = p.getTotalLength();
      p.setAttribute("style", "fill:var(--west-fill);fill-opacity:0;stroke:var(--west-line);stroke-miterlimit:10;" +
        "stroke-width:" + Math.max(2, 1.4 * unit).toFixed(3) + "px;stroke-dasharray:" + len + ";stroke-dashoffset:" + len);
    });

    /* The stack */
    var COPIES = 16, LAG = 0.03;                 // copies, and seconds each one is behind the next
    var TINTS = 8;                               // colour steps from front to back
    var ROOM = 0.14;                             // canvas margin round the tag, share of its width
    var outline = new Path2D();
    paths.forEach(function (p) { outline.addPath(new Path2D(p.getAttribute("d"))); });
    canvas.className = "draw-stack";
    layer.insertBefore(canvas, svg);
    svg.style.position = "relative";

    var stride = 1;                              // 2 = every other copy, on slow machines
    var sprites = [], scale = 1, cssW = 0, cssH = 0, room = 0;
    var build = function () {
      var w = layer.offsetWidth, h = layer.offsetHeight;
      if (!w) return;
      cssW = w; cssH = h; room = w * ROOM;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      scale = dpr * w / vb.width;                // canvas pixels per SVG unit
      canvas.width = Math.round((w + room * 2) * dpr);
      canvas.height = Math.round((h + room * 2) * dpr);
      canvas.style.cssText = "left:" + -room + "px;top:" + -room + "px;width:" + (w + room * 2) + "px;height:" + (h + room * 2) + "px";
      var css = getComputedStyle(layer);
      var near = css.getPropertyValue("--west-near").trim(), mid = css.getPropertyValue("--west-mid").trim(), far = css.getPropertyValue("--west-far").trim();
      var tint = gsap.utils.interpolate([near, mid, far]);
      sprites = [];
      for (var i = 0; i < TINTS; i++) {
        var c = document.createElement("canvas"), x = c.getContext("2d");
        c.width = Math.ceil(vb.width * scale); c.height = Math.ceil(vb.height * scale);
        x.scale(scale, scale);
        x.translate(-vb.x, -vb.y);
        x.lineJoin = "round";
        x.fillStyle = css.getPropertyValue("--west-body").trim() || "#000";
        x.strokeStyle = tint(i / (TINTS - 1));
        x.lineWidth = Math.max(1.5, 0.9 * unit);
        x.fill(outline);
        x.stroke(outline);
        sprites.push(c);
      }
    };

    var trail = makeTrail(COPIES, LAG), lean = { x: 0, y: 0 };
    var paint = function (delta) {
      trail.step(delta);
      if (layer.offsetWidth !== cssW) build();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var cx = canvas.width / 2, cy = canvas.height / 2;
      for (var i = COPIES; i > 0; i -= stride) {         // far ones first
        var k = i / COPIES, p = trail.at(i), s = 1 - p.depth * k;
        var img = sprites[Math.min(TINTS - 1, Math.floor((i - 1) / COPIES * TINTS))];
        if (!img) return;
        ctx.setTransform(s, 0, 0, s, cx + p.x * k * scale, cy + p.y * k * scale);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
      }
      svg.style.transform = "translate3d(" + (lean.x / unit).toFixed(2) + "px," + (lean.y / unit).toFixed(2) + "px,0)";
    };
    build();
    var recolour = function () { requestAnimationFrame(build); };
    new MutationObserver(recolour).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolour);

    hideStill(svg);
    var tl = gsap.timeline({ delay: 0.15 });
    // the long stroke is written like a tag: quick, with a slow start
    tl.to(paths[0], { strokeDashoffset: 0, duration: 1.3, ease: "power2.inOut" }, 0);
    paths.slice(1).forEach(function (p, i) {
      tl.to(p, { strokeDashoffset: 0, duration: 0.25, ease: "power1.out" }, 1.05 + i * 0.07);
    });
    tl.to(paths, { fillOpacity: 1, strokeWidth: 2, duration: 0.45, ease: "power1.out" }, 1.25);
    tl.set(paths, { strokeDasharray: "none" }, 1.75);
    tl.call(play, null, 1.7);

    function play() {
      var on = false, px = 0, py = 0, t = 0, running = false, frames = 0, spent = 0;
      var clamp = gsap.utils.clamp(-1, 1);
      var tick = function (time, delta) {
        delta = Math.min(delta, 60);
        if (stride === 1 && ++frames > 15) {
          spent += delta;
          if (frames === 60) { if (spent / 45 > 23) stride = 2; frames = spent = 0; }
        }
        t += delta / 1000;
        var tx, ty, depth, lx = 0, ly = 0;
        if (on) {
          var s = layer.getBoundingClientRect();
          // -1..1 from the middle of the tag
          var nx = clamp((px - s.left - s.width / 2) / (s.width / 2));
          var ny = clamp((py - s.top - s.height / 2) / (s.height * 0.75));
          tx = -nx * 85; ty = -ny * 75; depth = 0.1;
          lx = nx * 8; ly = ny * 7;
        } else {
          // a slow swirl round where the export has its shadow
          tx = 20 + 30 * Math.sin(t * 2 * Math.PI / 5.3); ty = 26 + 22 * Math.cos(t * 2 * Math.PI / 4.1); depth = 0.03;
        }
        trail.pull(tx, ty, depth, delta);
        var ease = 1 - Math.exp(-delta / 180);
        lean.x += (lx - lean.x) * ease;
        lean.y += (ly - lean.y) * ease;
        paint(delta);
      };
      link.addEventListener("pointermove", function (e) { on = true; px = e.clientX; py = e.clientY; });
      link.addEventListener("pointerleave", function () { on = false; });
      link.addEventListener("pointercancel", function () { on = false; });
      new IntersectionObserver(function (entries) {        // rests while off screen
        var seen = entries[entries.length - 1].isIntersecting;
        if (seen === running) return;
        running = seen;
        if (seen) gsap.ticker.add(tick); else gsap.ticker.remove(tick);
      }).observe(link);
    }
  }

  /* Peace Palace (Illustrations opening): built like a real one. The red
     outline drawing traces itself; the big blocks (walls, roofs) fall into it
     from the bottom up, and the outline fades once the first ones have landed;
     then the small parts (windows, chimneys, turrets, spires) drop in, also
     from the bottom up. Afterwards the pointer is an x-ray: a circle that
     shows the outline drawing inside the building (on touch: a sideways drag).
     It passes over once by itself, as a hint.
     The SVG holds both drawings: .part-colour under .part-outline. */
  function playPeace(svg) {
    var colour = svg.querySelector(".part-colour"), outline = svg.querySelector(".part-outline");
    if (!colour || !outline) { drawFail(); return; }
    var NS = "http://www.w3.org/2000/svg";
    var GEOMETRY = "path,rect,circle,ellipse,polygon,polyline,line";
    var vb = svg.viewBox.baseVal, frame = svg.getBoundingClientRect();
    var unit = vb.width / (frame.width || vb.width);       // SVG units per screen px
    var minW = (1.1 * unit).toFixed(3) + "px";

    var lines = [];
    slice(outline.querySelectorAll(GEOMETRY)).forEach(function (el) {
      if (el.closest("clipPath,mask,pattern")) return;
      var len = 0;
      try { len = el.getTotalLength(); } catch (e) { len = 0; }
      if (!len) return;
      var w = getComputedStyle(el).strokeWidth;
      el.style.strokeWidth = "max(" + w + ", " + minW + ")";   // hairlines stay visible
      el.style.strokeDasharray = len + 1;
      el.style.strokeDashoffset = len + 1;
      lines.push(el);
    });

    /* Sort the colour drawing into things that fall as one. Every shape gets
       its own <g> to move (some have a transform of their own), and stays at
       its place in the paint order. */
    var pieces = slice(colour.children).filter(function (el) { return el.tagName !== "defs"; }).map(function (el) {
      // a wall or a roof: one filled shape (turrets and windows are symbols, <use>)
      var solid = el.tagName !== "use" && el.tagName !== "g" && getComputedStyle(el).fill !== "none";
      var r = el.getBoundingClientRect(), g = document.createElementNS(NS, "g");
      colour.insertBefore(g, el);
      g.appendChild(el);
      return { g: [g], solid: solid, x: (r.left - frame.left) * unit, y: (r.top - frame.top) * unit, r: (r.right - frame.left) * unit, b: (r.bottom - frame.top) * unit };
    });
    var blocks = [], parts = [];
    pieces.forEach(function (p) {
      var w = p.r - p.x, h = p.b - p.y;
      if (p.solid && w * h > 4200 && h > 24) { blocks.push(p); return; }
      // a small shape joins the thing it touches, as long as that stays the
      // size of a window, a chimney or a turret; long bands stay on their own
      for (var i = w > 64 ? -1 : parts.length - 1; i >= 0; i--) {
        var q = parts[i];
        if (q.band || p.x > q.r + 0.5 || p.r < q.x - 0.5 || p.y > q.b + 0.5 || p.b < q.y - 0.5) continue;
        var x = Math.min(p.x, q.x), y = Math.min(p.y, q.y), r = Math.max(p.r, q.r), b = Math.max(p.b, q.b);
        if (r - x > 64 || b - y > 200) continue;
        q.x = x; q.y = y; q.r = r; q.b = b;
        q.g.push(p.g[0]);
        return;
      }
      p.band = w > 64;
      parts.push(p);
    });
    var upwards = function (a, b) { return b.b - a.b || a.x - b.x; };      // the lowest first
    blocks.sort(upwards);
    parts.sort(upwards);

    gsap.set(colour.querySelectorAll(":scope > g"), { opacity: 0 });
    hideStill(svg);

    var tl = gsap.timeline({ delay: 0.15, onComplete: xray });
    var drop = function (p, from, time, at) {
      tl.fromTo(p.g, { y: -from }, { y: 0, duration: time, ease: "power2.in" }, at);
      tl.to(p.g, { opacity: 1, duration: time * 0.4, ease: "none" }, at);
    };
    // 1. the outline draws
    tl.to(lines, { strokeDashoffset: 0, duration: 0.7, ease: "power1.inOut", stagger: { amount: 1.5 } }, 0);
    // 2. the big blocks fall in, one after another
    var at = 2.1, every = 1.7 / Math.max(1, blocks.length - 1);
    blocks.forEach(function (p, i) { drop(p, 300, 0.5, at + i * every); });
    // the outline goes once the first blocks have landed
    tl.to(outline, { opacity: 0, duration: 0.8, ease: "power1.inOut" }, at + 0.5 + every * 2);
    // 3. the small parts
    at += 1.7 + 0.3;
    every = 2 / Math.max(1, parts.length - 1);
    parts.forEach(function (p, i) { drop(p, 90, 0.36, at + i * every); });

    /* The x-ray: a round window, filled with the page colour, with the outline
       drawing in it. The window moves one way and the drawing the other, so
       the lines stay exactly on the building. Only transforms change. */
    function xray() {
      var link = svg.closest("[data-draw]"), layer = svg.parentNode;
      var lens = document.createElement("span"), plan = document.createElementNS(NS, "svg");
      lens.className = "xray";
      plan.setAttribute("viewBox", svg.getAttribute("viewBox"));
      lines.forEach(function (el) { el.style.strokeDasharray = el.style.strokeDashoffset = ""; });
      gsap.set(outline, { opacity: 1 });
      plan.appendChild(outline);
      lens.appendChild(plan);
      layer.appendChild(lens);

      var cssW = 0, size = 0;
      var fit = function () {
        cssW = layer.offsetWidth;
        size = Math.round(Math.max(110, Math.min(250, cssW * 0.27)));
        lens.style.width = lens.style.height = size + "px";
        plan.style.width = cssW + "px";
        plan.style.height = layer.offsetHeight + "px";
      };
      fit();
      var on = false, aim = { x: 0, y: 0 }, now = { x: 0, y: 0 }, open = { v: 0 }, hint = null, ticking = false;
      var draw = function () {
        var x = now.x - size / 2, y = now.y - size / 2;
        lens.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0) scale(" + open.v.toFixed(3) + ")";
        plan.style.transform = "translate3d(" + (-x).toFixed(2) + "px," + (-y).toFixed(2) + "px,0)";
      };
      var tick = function (time, delta) {
        if (layer.offsetWidth !== cssW) fit();
        var k = hint ? 1 : 1 - Math.exp(-Math.min(delta, 60) / 70);
        now.x += (aim.x - now.x) * k;
        now.y += (aim.y - now.y) * k;
        draw();
        if (!on && !hint && open.v < 0.001) { gsap.ticker.remove(tick); ticking = false; }     // nothing to show: rest
      };
      var run = function () { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
      var show = function (yes) { gsap.to(open, { v: yes ? 1 : 0, duration: yes ? 0.45 : 0.3, ease: yes ? "power3.out" : "power2.in", overwrite: true }); };
      var leave = function () { if (on) { on = false; show(false); } };
      var item = link.closest(".reel__item");
      var look = function (e) {
        if (item && !item.classList.contains("is-active")) { leave(); return; }
        var b = layer.getBoundingClientRect();
        aim.x = e.clientX - b.left;
        aim.y = e.clientY - b.top - (e.pointerType === "touch" ? size * 0.6 : 0);       // above the finger
        if (hint) { hint.kill(); hint = null; }
        if (on) return;
        on = true;
        if (open.v < 0.05) { now.x = aim.x; now.y = aim.y; }       // opens where the pointer is
        show(true);
        run();
      };
      /* Touch: a swipe turns the carousel, so the x-ray opens when a finger
         rests on the building, and then follows it until it lifts. */
      var hold = 0, held = false, touch = false, x0 = 0, y0 = 0;
      link.addEventListener("pointerdown", function (e) {
        touch = e.pointerType === "touch";
        held = false;
        clearTimeout(hold);
        if (!touch) return;
        x0 = e.clientX; y0 = e.clientY;
        hold = setTimeout(function () { held = true; look(e); }, 260);
      });
      link.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "touch") { look(e); return; }
        if (held) { e.stopPropagation(); look(e); }              // not a swipe
        else if (Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 10) clearTimeout(hold);
      });
      link.addEventListener("touchmove", function (e) { if (held && e.cancelable) e.preventDefault(); }, { passive: false });
      link.addEventListener("pointerup", function (e) { clearTimeout(hold); if (held) e.stopPropagation(); });
      link.addEventListener("contextmenu", function (e) { if (touch) e.preventDefault(); });
      link.addEventListener("click", function (e) {              // lifting the finger is not a tap
        if (!held) return;
        held = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }, true);
      link.addEventListener("pointerleave", leave);
      link.addEventListener("pointercancel", function () { clearTimeout(hold); leave(); });

      // once by itself: from the tower across to the right wing
      var h = layer.offsetHeight;
      aim.x = now.x = cssW * 0.1; aim.y = now.y = h * 0.4;
      draw();
      hint = gsap.timeline({ delay: 0.4, onComplete: function () { hint = null; } })
        .call(function () { show(true); run(); })
        .to(aim, { x: cssW * 0.86, duration: 3.2, ease: "sine.inOut" }, 0.3)
        .to(aim, { y: h * 0.74, duration: 1.7, ease: "sine.inOut" }, 0.3)          // down the tower first, so it stays on the building
        .call(function () { show(false); }, null, 3.4);
    }
  }

  // The stills under a drawing stay see-through for good (the drawing is the piece now).
  function hideStill(svg) {
    var link = svg.closest("[data-draw]");
    if (link) slice(link.querySelectorAll("img")).forEach(function (img) { img.style.opacity = "0"; });
  }

  /* ------------------------------ Carousels ------------------------------- */

  function Reel(reel) {
    var wrap = reel.closest(".reel-wrap");
    var track = reel.querySelector(".reel__track");
    var items = slice(reel.querySelectorAll(".reel__item"));
    var controls = wrap.querySelector(".reel-controls");
    var prev = wrap.querySelector("[data-reel-prev]");
    var next = wrap.querySelector("[data-reel-next]");
    var count = wrap.querySelector(".reel-count");
    var n = items.length;
    var centres = [];
    var step = 1;            // page scroll per piece, px
    var active = -1;

    /* data-loop: the row has no ends. Copies of the two pieces from the
       other end stand at each side; going past the last piece slides
       onto a copy, then the page jumps to the real one, which looks the same. */
    var edge = reel.hasAttribute("data-loop") && n > 2 ? 2 : 0;
    var shift = 0;           // how far the row is moved on from the page scroll, in pieces
    var turning = false;     // sliding past an end
    var copy = function (item) {
      var li = item.cloneNode(true), link = li.querySelector(".reel__link"), box = document.createElement("div");
      li.classList.remove("is-active");
      li.setAttribute("aria-hidden", "true");
      box.className = link.className;
      slice(link.querySelectorAll("img")).forEach(function (img) { img.alt = ""; box.appendChild(img); });
      link.parentNode.replaceChild(box, link);
      return li;
    };
    var before = edge ? items.slice(-edge).map(copy) : [];
    var after = edge ? items.slice(0, edge).map(copy) : [];
    before.forEach(function (li) { track.insertBefore(li, items[0]); });
    after.forEach(function (li) { track.appendChild(li); });
    var all = before.concat(items, after);     // piece i is all[i + edge]

    if (controls) controls.hidden = false;
    if (count) count.hidden = false;

    // Pin: the wrap gets its height from --n, and one snap marker per piece.
    wrap.classList.add("reel-wrap--pin");
    wrap.style.setProperty("--n", n);
    var marks = items.map(function (_, i) {
      var m = document.createElement("span");
      m.className = "reel-snap";
      m.setAttribute("aria-hidden", "true");
      m.style.setProperty("--i", i);
      wrap.appendChild(m);
      return m;
    });

    // The pieces are lazy images, but browsers do not fetch the ones just
    // outside a clipped row, so the side pieces stayed blank. Once the
    // carousel is near the screen, load every piece (only the copy that suits
    // the theme; the hidden one loads if the theme changes).
    var near = false;
    var loadAll = function () {
      if (!near) return;
      slice(reel.querySelectorAll("img[loading='lazy']")).forEach(function (img) {
        if (getComputedStyle(img).display !== "none") img.loading = "eager";
      });
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { near = true; loadAll(); }
      }, { rootMargin: "100% 0px" }).observe(wrap);
    } else {
      near = true;
      loadAll();
    }

    var measure = function () {
      centres = all.map(function (it) { return it.offsetLeft + it.offsetWidth / 2; });
      step = n > 1 ? marks[1].offsetTop - marks[0].offsetTop : 1;
    };

    // Page scroll position (px) at which piece i sits in the middle
    var spotOf = function (i) {
      return wrap.getBoundingClientRect().top + window.scrollY - headerH() + i * step;
    };

    // How far along the row the page scroll is: 0 … n-1, fractional
    var progress = function () {
      return clamp((headerH() - wrap.getBoundingClientRect().top) / step, 0, n - 1);
    };

    var setActive = function (i) {
      if (i === active) return;
      if (active > -1) items[active].classList.remove("is-active");
      active = i;
      items[i].classList.add("is-active");
      if (count) count.innerHTML = '<span class="reel-count__now">' + pad(i + 1) + "</span> / " + pad(n);
      if (prev) prev.disabled = !edge && i === 0;
      if (next) next.disabled = !edge && i === n - 1;
    };

    var update = function () {
      if (!reel.clientWidth || !centres.length) return;    // category hidden
      var p = progress() + shift + edge;                   // place in the row, copies included
      var k = clamp(Math.floor(p), 0, Math.max(0, all.length - 2));
      var centre = n > 1 ? centres[k] + (p - k) * (centres[k + 1] - centres[k]) : centres[0];
      track.style.transform = "translate3d(" + (-(centre - reel.clientWidth / 2)).toFixed(1) + "px,0,0)";
      all.forEach(function (it, i) {
        it.style.setProperty("--f", Math.max(0, 1 - Math.abs(i - p)).toFixed(3));
        // shrink toward the middle, so the side pieces stay in view
        it.style.setProperty("--o", centres[i] < centre ? "100%" : "0%");
      });
      setActive((Math.round(p) - edge + n) % n);
    };

    var heading = -1;      // piece a glide is on its way to, or -1
    var landed = 0;        // when a glide last arrived (ms)

    // The arriving piece jumps in: up from below, a slight tilt, overshoot.
    var jump = function (i, dir) {
      if (!animate()) return;
      var imgs = items[i].querySelectorAll(".reel__link > img, .reel__link > .draw-layer");
      gsap.killTweensOf(imgs);
      gsap.fromTo(imgs,
        { y: 40, rotation: 3 * dir, scale: 0.93 },
        { y: 0, rotation: 0, scale: 1, duration: 1.25, delay: 0.15, ease: "back.out(1.2)", clearProps: "transform" });
    };

    var goTo = function (i) {
      i = clamp(i, 0, n - 1);
      var from = heading > -1 ? heading : active;
      if (i !== from) jump(i, i > from ? 1 : -1);
      heading = i;
      glideTo(spotOf(i), function () { heading = -1; landed = Date.now(); });
    };

    // Past an end of a looping row: slide onto the copy, then swap to the real one.
    var turn = function (dir) {
      var to = dir < 0 ? n - 1 : 0;
      var land = function () {
        shift = 0;
        turning = false;
        window.scrollTo({ top: spotOf(to), behavior: "instant" });
        update();
        landed = Date.now();
      };
      stopGlide();
      heading = -1;
      if (!animate()) { land(); return; }
      turning = true;
      var o = { v: 0 };
      gsap.to(o, {
        v: (dir < 0 ? -1 : n) - progress(),
        duration: 1.2,
        ease: "power2.inOut",
        onUpdate: function () { shift = o.v; update(); },
        onComplete: land
      });
    };
    var go = function (dir) {
      if (turning) return;
      var to = active + dir;
      if (edge && (to < 0 || to > n - 1)) turn(dir);
      else goTo(to);
    };

    if (prev) prev.addEventListener("click", function () { go(-1); });
    if (next) next.addEventListener("click", function () { go(1); });

    // Tabbing to a link in a piece that is not in the middle brings it there.
    reel.addEventListener("focusin", function (e) {
      var i = items.indexOf(e.target.closest(".reel__item"));
      if (i > -1 && i !== active && e.target.matches(":focus-visible")) goTo(i);
    });

    reel.addEventListener("keydown", function (e) {
      var to = null;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        go(e.key === "ArrowLeft" ? -1 : 1);
        return;
      }
      if (turning) return;
      if (e.key === "Home") to = 0;
      else if (e.key === "End") to = n - 1;
      if (to === null) return;
      e.preventDefault();
      goTo(to);
    });

    // Sideways trackpad / shift+wheel: scroll the page instead. One slot
    // width of sideways movement = one piece.
    var perPx = function () {
      var k = clamp(Math.floor(progress()), 0, Math.max(0, n - 2)) + edge;
      return step / ((centres[k + 1] - centres[k]) || 1);
    };
    reel.addEventListener("wheel", function (e) {
      var dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      if (!dx || Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
      e.preventDefault();
      pauseSnap(250);
      window.scrollBy({ top: dx * perPx(), behavior: "instant" });
    }, { passive: false });

    // Sideways touch swipe (CSS touch-action: pan-y leaves it to us; up/down
    // swipes stay native page scroll). On release, settle on a piece, one
    // further in the swipe's direction if it was a flick.
    var drag = null;
    var dragged = false;
    reel.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      drag = { id: e.pointerId, x: e.clientX, x0: e.clientX, from: active };
      dragged = false;
    });
    reel.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      drag.x = e.clientX;
      if (Math.abs(e.clientX - drag.x0) > 8) { dragged = true; pauseSnap(); }
      window.scrollBy({ top: -dx * perPx(), behavior: "instant" });
    });
    var endDrag = function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var moved = e.clientX - drag.x0;
      var to = Math.round(progress());
      if (to === drag.from && Math.abs(moved) > 30) to += moved < 0 ? 1 : -1;
      drag = null;
      resumeSnap();
      if (dragged) { goTo(to); pauseSnap(700); }
    };
    reel.addEventListener("pointerup", endDrag);
    reel.addEventListener("pointercancel", endDrag);

    // Clicking a side piece brings it to the middle (a swipe that ends on a
    // piece does nothing). The middle piece has no click, unless it is a link
    // to its full size: that one must not see the other clicks, hence capture.
    reel.addEventListener("click", function (e) {
      var item = e.target.closest(".reel__item");
      if (!item) return;
      var i = all.indexOf(item) - edge;
      if (!dragged && !turning && i === active) return;
      e.preventDefault();
      e.stopPropagation();
      if (dragged) { dragged = false; return; }
      if (turning) return;
      if (i < 0) turn(-1);
      else if (i > n - 1) turn(1);
      else goTo(i);
    }, true);

    // Scrolling stopped: inside the pinned stretch, glide to the nearest
    // piece. Stopping a little above the first one pulls the carousel in;
    // past the last one the page is free, so you can always scroll on.
    this.settle = function () {
      if (!reel.clientWidth || n < 2 || turning) return;
      var raw = (headerH() - wrap.getBoundingClientRect().top) / step;
      if (raw < -0.4 || raw > n - 1) return;
      var to = clamp(Math.round(raw), 0, n - 1);
      if (Math.abs(raw - to) * step > 2) goTo(to);
    };

    // Wheel while pinned: the piece one step on in the wheel's direction;
    // null to swallow it (still gliding to the first or last piece); false
    // to leave the wheel to the page (not pinned, or resting at either end).
    this.wheelTarget = function (dy) {
      if (!reel.clientWidth || n < 2) return false;
      if (turning) return null;
      var raw = (headerH() - wrap.getBoundingClientRect().top) / step;
      var cur = heading > -1 ? heading : raw;
      if (heading > -1 && (dy > 0 ? heading === n - 1 : heading === 0)) return null;
      // just landed on the first or last piece: hold a moment before letting
      // the page scroll on, so the tail of a wheel spin does not throw you out
      if (Date.now() - landed < 500 && Math.abs(raw - (dy > 0 ? n - 1 : 0)) < 0.02) return null;
      if (dy > 0) {
        if (cur < -0.6 || cur >= n - 1 - 0.02) return false;
        return cur < -0.02 ? 0 : Math.floor(cur + 0.02) + 1;     // (resting spots can read -0.003)
      }
      if (cur <= 0.02 || cur > n - 1 + 0.6) return false;
      return cur > n - 1 + 0.02 ? n - 1 : Math.ceil(cur - 0.02) - 1;
    };
    this.goTo = goTo;

    this.refresh = function () { measure(); update(); };
    this.update = update;
    this.loadAll = loadAll;
  }

  var reels = slice(showcase.querySelectorAll(".reel")).map(function (el) {
    return { el: el, reel: new Reel(el) };
  });

  // One wheel click = one piece. A mouse wheel click (or a line-based delta)
  // always counts, also mid-glide, so quick clicks queue up. A trackpad sends
  // a stream of small deltas plus momentum: only the first one after a short
  // pause counts, and the rest of the stream is swallowed.
  var lastWheel = 0;
  window.addEventListener("wheel", function (e) {
    if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    var now = Date.now();
    var gap = now - lastWheel;
    lastWheel = now;
    for (var k = 0; k < reels.length; k++) {
      var to = reels[k].reel.wheelTarget(e.deltaY);
      if (to === false) continue;
      e.preventDefault();
      if (to === null) return;
      var click = e.deltaMode !== 0 || Math.abs(e.deltaY) >= 50;
      if (click || (!glide && gap > 200)) reels[k].reel.goTo(to);
      return;
    }
  }, { passive: false });

  var settleTimer = 0;
  var scrollFrame = 0;
  window.addEventListener("scroll", function () {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(function () {
      if (glide || Date.now() < snapPausedUntil) return;
      reels.forEach(function (r) { r.reel.settle(); });
    }, 180);
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(function () {
      scrollFrame = 0;
      reels.forEach(function (r) { r.reel.update(); });
    });
  }, { passive: true });

  // Theme switch: the other copy of a two-copy logo may not be loaded yet.
  var onTheme = function () { reels.forEach(function (r) { r.reel.loadAll(); }); };
  new MutationObserver(onTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  var schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
  if (schemeQuery.addEventListener) schemeQuery.addEventListener("change", onTheme);

  var resizeFrame = 0;
  window.addEventListener("resize", function () {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(function () {
      resizeFrame = 0;
      reels.forEach(function (r) { r.reel.refresh(); });
    });
  });

  reels.forEach(function (r) { r.reel.refresh(); });

  /* Category links (and the "Next: …" button under a carousel) jump straight to the category's opening piece (no smooth
     scroll through the long pinned carousels in between); the category fades
     in so the jump does not feel like a cut. */
  showcase.addEventListener("click", function (e) {
    var link = e.target.closest(".reel-cats a, .reel-next a");
    if (!link || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    var id = link.getAttribute("href").slice(1);
    var target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    stopGlide();
    var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || headerH();
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - margin, behavior: "instant" });
    if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    var cat = target.closest(".cat");
    if (cat && animate()) gsap.fromTo(cat, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power2.out", clearProps: "opacity" });
  });

  // Fonts and the scrollbar settling can move things a little after load.
  window.addEventListener("load", function () { reels.forEach(function (r) { r.reel.refresh(); }); });
})();
