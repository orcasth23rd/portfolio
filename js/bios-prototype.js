/* BIOS case study: a clickable prototype built from the Figma screens.
   Each screen is an image with invisible buttons laid over its links
   (positions measured in Figma, in the screen's own pixels). Desktop screens
   scroll inside a browser frame; mobile screens scroll inside a phone, with
   the booking steps' bottom bar pinned to the bottom like on a real phone. */
(function () {
  "use strict";

  var root = document.getElementById("proto");
  if (!root) return;

  var BASE = "../assets/images/bios-ui/";
  var ORDER = ["home", "showtime", "seats", "food", "payment", "done", "menu"];
  var NAMES = {
    home: "Home",
    showtime: "Showtime",
    seats: "Seats",
    food: "Food & drinks",
    payment: "Payment",
    done: "Confirmed",
    menu: "Menu"
  };
  var URLS = {
    home: "bios.nl",
    showtime: "bios.nl/films/the-amateur",
    seats: "bios.nl/films/the-amateur/seats",
    food: "bios.nl/films/the-amateur/food",
    payment: "bios.nl/checkout",
    done: "bios.nl/checkout/confirmed",
    menu: "bios.nl/food-and-drinks"
  };

  // Shared hotspots
  var D_LOGO = { to: "home", label: "BIOS logo", x: 112, y: 14, w: 76, h: 43 };
  var D_FOOD = { to: "menu", label: "Food & drinks in the menu", x: 411, y: 19, w: 112, h: 34 };
  var D_BACK = function (to) { return { to: to, label: "Back", x: 112, y: 97, w: 74, h: 34 }; };
  var M_LOGO = { to: "home", label: "BIOS logo", x: 12, y: 8, w: 71, h: 40 };
  var M_MENU = { to: "menu", label: "Menu", x: 338, y: 8, w: 44, h: 40 };
  var M_BACK = function (to) { return { to: to, label: "Back", x: 14, y: 64, w: 44, h: 44 }; };
  var M_TIMES = [
    { to: "showtime", label: "14:30", x: 20, y: 874, w: 82, h: 57 },
    { to: "showtime", label: "17:15", x: 110, y: 874, w: 82, h: 57 },
    { to: "showtime", label: "20:00", x: 199, y: 874, w: 82, h: 57 },
    { to: "showtime", label: "22:40", x: 289, y: 874, w: 82, h: 57 }
  ];

  var S = {
    home: {
      d: { src: "01-home.webp", w: 1440, h: 2513, spots: [
        { to: "showtime", label: "Book tickets", x: 120, y: 634, w: 141, h: 50 },
        { to: "showtime", label: "14:30", x: 120, y: 547, w: 78, h: 59 },
        { to: "showtime", label: "17:15", x: 208, y: 547, w: 72, h: 59 },
        { to: "showtime", label: "20:00", x: 290, y: 547, w: 84, h: 59 },
        { to: "showtime", label: "22:40", x: 384, y: 547, w: 81, h: 59 },
        { to: "showtime", label: "The Amateur poster", x: 920, y: 144, w: 400, h: 593 },
        { to: "menu", label: "Food & drinks in the menu", x: 412, y: 19, w: 112, h: 34 },
        D_LOGO
      ] },
      m: { src: "m-home.webp", w: 390, h: 2540, spots: [
        { to: "showtime", label: "Book tickets", x: 20, y: 951, w: 350, h: 50 },
        { to: "showtime", label: "The Amateur poster", x: 20, y: 76, w: 350, h: 525 },
        M_LOGO, M_MENU
      ].concat(M_TIMES) }
    },
    showtime: {
      d: { src: "02-showtime.webp", w: 1440, h: 1374, spots: [
        { to: "seats", label: "Choose seats", x: 965, y: 515, w: 330, h: 50 },
        { to: "home", label: "Back to film", x: 112, y: 97, w: 118, h: 34 }, D_LOGO, D_FOOD
      ] },
      m: { src: "m-showtime.webp", w: 390, h: 946, spots: [M_BACK("home"), M_LOGO, M_MENU],
        bar: { src: "mbar-showtime.webp", h: 92, spots: [{ to: "seats", label: "Choose seats", x: 224, y: 16, w: 146, h: 48 }] } }
    },
    seats: {
      d: { src: "03-seats.webp", w: 1440, h: 1175, spots: [
        { to: "food", label: "Continue", x: 965, y: 573, w: 330, h: 50 },
        D_BACK("showtime"), D_LOGO, D_FOOD
      ] },
      m: { src: "m-seats.webp", w: 390, h: 778, spots: [M_BACK("showtime"), M_LOGO, M_MENU],
        bar: { src: "mbar-seats.webp", h: 92, spots: [{ to: "food", label: "Continue", x: 256, y: 16, w: 114, h: 48 }] } }
    },
    food: {
      d: { src: "04-food-preorder.webp", w: 1440, h: 1485, spots: [
        { to: "payment", label: "Continue to payment", x: 965, y: 627, w: 330, h: 50 },
        D_BACK("seats"), D_LOGO
      ] },
      m: { src: "m-food.webp", w: 390, h: 989, spots: [M_BACK("seats"), M_LOGO, M_MENU],
        bar: { src: "mbar-food.webp", h: 92, spots: [{ to: "payment", label: "Continue", x: 256, y: 16, w: 114, h: 48 }] } }
    },
    payment: {
      d: { src: "05-payment.webp", w: 1440, h: 1418, spots: [
        { to: "done", label: "Pay €22.47", x: 965, y: 654, w: 330, h: 50 },
        D_BACK("food"), D_LOGO
      ] },
      m: { src: "m-payment.webp", w: 390, h: 1155, spots: [M_BACK("food"), M_LOGO, M_MENU],
        bar: { src: "mbar-payment.webp", h: 92, spots: [{ to: "done", label: "Pay now", x: 238, y: 16, w: 132, h: 48 }] } }
    },
    done: {
      d: { src: "07-done.webp", w: 1440, h: 1188, spots: [
        { to: "home", label: "Back to home", x: 736, y: 716, w: 153, h: 52 },
        D_LOGO, D_FOOD
      ] },
      m: { src: "m-done.webp", w: 390, h: 1052, spots: [
        { to: "home", label: "Back to home", x: 20, y: 735, w: 350, h: 50 },
        M_LOGO, M_MENU
      ] }
    },
    menu: {
      d: { src: "06-food-menu.webp", w: 1440, h: 2199, spots: [
        D_LOGO,
        { to: "home", label: "Films in the menu", x: 220, y: 19, w: 54, h: 34 }
      ] },
      m: { src: "m-menu.webp", w: 390, h: 2208, spots: [M_LOGO] }
    }
  };

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var state = {
    device: window.matchMedia("(max-width: 760px)").matches ? "m" : "d",
    screen: "home"
  };

  var els = {
    d: {
      viewport: root.querySelector(".proto-desktop .proto-viewport"),
      img: root.querySelector(".proto-desktop .proto-screen img"),
      layer: root.querySelector(".proto-desktop .proto-spots"),
      url: root.querySelector(".proto-url")
    },
    m: {
      viewport: root.querySelector(".proto-phone .proto-viewport"),
      img: root.querySelector(".proto-phone .proto-screen img"),
      layer: root.querySelector(".proto-phone .proto-spots"),
      bar: root.querySelector(".proto-mbar"),
      barImg: root.querySelector(".proto-mbar img"),
      barLayer: root.querySelector(".proto-mbar .proto-spots")
    },
    tabs: root.querySelector(".proto-tabs"),
    devices: root.querySelectorAll("[data-device]"),
    live: root.querySelector(".proto-live"),
    toggle: root.querySelector(".proto-show")
  };

  function pct(v, of) { return (v / of * 100).toFixed(3) + "%"; }

  function spotButton(s, W, H) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "proto-hs";
    b.style.left = pct(s.x, W);
    b.style.top = pct(s.y, H);
    b.style.width = pct(s.w, W);
    b.style.height = pct(s.h, H);
    b.setAttribute("aria-label", s.label + ": go to " + NAMES[s.to]);
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      go(s.to);
    });
    return b;
  }

  function fill(layer, spots, W, H) {
    layer.textContent = "";
    spots.forEach(function (s) { layer.appendChild(spotButton(s, W, H)); });
  }

  function render() {
    var dev = state.device, data = S[state.screen][dev], e = els[dev];
    root.setAttribute("data-device", dev === "d" ? "desktop" : "mobile");

    e.img.src = BASE + data.src;
    e.img.width = data.w;
    e.img.height = data.h;
    e.img.alt = "BIOS " + NAMES[state.screen] + " screen, " + (dev === "d" ? "desktop" : "mobile");
    fill(e.layer, data.spots, data.w, data.h);
    e.viewport.scrollTop = 0;

    if (dev === "d") {
      e.url.textContent = URLS[state.screen];
    } else if (data.bar) {
      e.bar.hidden = false;
      e.barImg.src = BASE + data.bar.src;
      fill(e.barLayer, data.bar.spots, data.w, data.bar.h);
    } else {
      e.bar.hidden = true;
      e.barLayer.textContent = "";
    }

    Array.prototype.forEach.call(els.tabs.querySelectorAll("button"), function (b) {
      if (b.getAttribute("data-screen") === state.screen) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
    Array.prototype.forEach.call(els.devices, function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-device") === (dev === "d" ? "desktop" : "mobile")));
    });
  }

  function go(screen) {
    if (!S[screen]) return;
    state.screen = screen;
    render();
    els.live.textContent = NAMES[screen] + " screen";
  }

  // Screen list
  ORDER.forEach(function (key, i) {
    var li = document.createElement("li");
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("data-screen", key);
    b.innerHTML = '<span class="proto-tabs__num">' + (i + 1) + "</span>" + NAMES[key];
    b.addEventListener("click", function () { go(key); });
    li.appendChild(b);
    els.tabs.appendChild(li);
  });

  Array.prototype.forEach.call(els.devices, function (b) {
    b.addEventListener("click", function () {
      state.device = b.getAttribute("data-device") === "desktop" ? "d" : "m";
      render();
      els.live.textContent = (state.device === "d" ? "Desktop" : "Mobile") + " view, " + NAMES[state.screen] + " screen";
    });
  });

  if (els.toggle) {
    els.toggle.addEventListener("change", function () {
      root.classList.toggle("show-hs", els.toggle.checked);
    });
  }

  // A click that misses every link flashes the clickable areas, as in Figma
  [els.d.viewport, els.m.viewport].forEach(function (vp) {
    vp.addEventListener("click", function (e) {
      if (e.target.closest(".proto-hs")) return;
      root.classList.remove("is-revealing");
      void root.offsetWidth;
      root.classList.add("is-revealing");
      window.setTimeout(function () { root.classList.remove("is-revealing"); }, reduce ? 1200 : 900);
    });
  });

  render();

  // Warm the cache for the rest of the flow once the page is idle
  var warm = function () {
    ORDER.forEach(function (k) {
      ["d", "m"].forEach(function (dv) {
        var i = new Image(); i.src = BASE + S[k][dv].src;
        if (S[k][dv].bar) { var j = new Image(); j.src = BASE + S[k][dv].bar.src; }
      });
    });
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(warm, { timeout: 4000 });
  else window.setTimeout(warm, 2500);
})();
