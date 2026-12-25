(() => {
  const { whatsapp, products, workshop: w } = window.DOO;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wa = (t) => `https://wa.me/${whatsapp}` + (t ? `?text=${encodeURIComponent(t)}` : "");
  $$("[data-wa]").forEach((a) => (a.href = wa(a.dataset.wa)));

  /* ---------- السلة ---------- */
  const KEY = "doo-cart";
  let memory = {};
  const clamp = (n) => Math.min(50, Math.max(1, Math.round(Number(n)) || 1));
  const read = () => {
    let c;
    try { c = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { c = memory; }
    return Object.fromEntries(Object.entries(c).filter(([id]) => Object.hasOwn(products, id)).map(([id, n]) => [id, clamp(n)]));
  };
  const write = (c) => { memory = c; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} render(); };
  const price = (id) => Number(products[id].price) || 0;

  const render = () => {
    const cart = read(), ids = Object.keys(cart);
    $$("[data-count]").forEach((e) => (e.textContent = ids.reduce((n, id) => n + cart[id], 0)));
    const list = $("[data-lines]");
    if (!list) return;
    $("[data-empty]").hidden = ids.length > 0;
    $("[data-full]").hidden = !ids.length;
    // نحدّث الصفوف الموجودة بدل إعادة بنائها حتى لا يضيع التركيز
    $$("li", list).forEach((li) => { if (!cart[li.dataset.id]) li.remove(); });
    ids.forEach((id) => {
      const p = products[id];
      let li = $(`li[data-id="${id}"]`, list);
      if (!li) {
        li = document.createElement("li");
        li.dataset.id = id;
        li.innerHTML = `<img alt=""><div><a></a><p class="tiny"></p></div>
          <div class="qty"><button type="button" data-step="-1" aria-label="أقل">−</button><input type="number" min="1" max="50" inputmode="numeric" aria-label="الكمية"><button type="button" data-step="1" aria-label="أكثر">+</button></div>
          <button type="button" class="link" data-remove>احذفي</button>`;
        $("img", li).src = p.image;
        $("a", li).href = p.page;
        $("a", li).textContent = p.name;
        list.append(li);
      }
      $(".tiny", li).textContent = price(id) ? `${price(id)} درهم للنسخة` : "السعر يُعلن قريباً";
      $("input", li).value = cart[id];
    });
    const known = ids.length && ids.every(price);
    const total = known ? `${ids.reduce((s, id) => s + price(id) * cart[id], 0)} درهم` : "نأكده لكِ على الواتساب";
    $("[data-total]").textContent = total;
    const text = ["مرحباً دوو 🌸 أبغى أطلب:", ...ids.map((id) => `• ${products[id].name}، الكمية: ${cart[id]}`),
      known ? `المجموع: ${total}` : "كم السعر وطريقة الاستلام؟"].join("\n");
    $("[data-order]").textContent = text;
    $("[data-send]").href = wa(text);
  };

  const list = $("[data-lines]");
  if (list) {
    const change = (id, n) => write({ ...read(), [id]: clamp(n) });
    list.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const id = b.closest("li").dataset.id, cart = read();
      if ("remove" in b.dataset) { delete cart[id]; write(cart); $("h1").tabIndex = -1; $("h1").focus(); }
      else change(id, cart[id] + Number(b.dataset.step));
    });
    list.addEventListener("change", (e) => change(e.target.closest("li").dataset.id, e.target.value));
  }

  $$("[data-add]").forEach((f) => {
    const input = f.elements.qty, id = f.dataset.add;
    $$("[data-q]", f).forEach((b) => b.addEventListener("click", () => (input.value = clamp(Number(input.value) + Number(b.dataset.q)))));
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const cart = read();
      write({ ...cart, [id]: clamp((cart[id] || 0) + clamp(input.value)) });
      input.value = 1;
      f.nextElementSibling.innerHTML = 'انضاف للسلة. <a href="cart.html">شوفي السلة</a>';
    });
  });
  $$("[data-price]").forEach((e) => { const n = price(e.dataset.price); if (n) e.textContent = `${n} درهم`; });
  $$("[data-spec]").forEach((e) => { const [id, k] = e.dataset.spec.split("."); if (products[id][k]) e.textContent = products[id][k]; });
  render();
  addEventListener("storage", render);
  addEventListener("pageshow", render);

  /* ---------- الكشف بالسحب ومعرض الصور ---------- */
  $$(".reveal").forEach((r) => {
    const i = $("input", r), set = () => r.style.setProperty("--p", i.value + "%");
    i.addEventListener("input", set); set();
  });
  $$(".thumbs button").forEach((b) => b.addEventListener("click", () => {
    $$(".thumbs button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    const big = $(".gal .big"); big.src = b.dataset.src; big.alt = b.dataset.alt;
  }));
  $$(".arrows").forEach((a) => {
    const rail = $(".rail", a.closest("section"));
    $$("button", a).forEach((b) => b.addEventListener("click", () => rail.scrollBy({ left: -b.dataset.dir * 480, behavior: "smooth" })));
  });

  /* ---------- الورشة: تُفتح فقط إذا اكتملت التفاصيل ---------- */
  const fill = (k, v) => $$(`[data-f="${k}"]`).forEach((e) => (e.textContent = v));
  const open = Boolean(w.confirmed && w.date && w.time && w.place && w.priceOne);
  if (open) {
    const cost = `${w.priceOne} درهم للمقعد` + (w.priceTwo ? `، ${w.priceTwo} للمقعدين` : "");
    fill("when", `${w.date}، ${w.time}`); fill("place", w.place); fill("price", cost);
    fill("faq", `${w.date}، ${w.time}. ${cost}.`);
    $$("[data-main-cta]").forEach((b) => (b.textContent = "احجزي مقعدكِ"));
  }
  const book = $("[data-book]");
  if (book) {
    const update = () => {
      const seats = $("input[name=seats]:checked").value;
      const text = open
        ? `وردة 🌸\nأبغى أحجز ${seats} في «الشتاء يزهر»، ${w.date}.`
        : `وردة 🌸\nبلّغوني أول ما يتحدد موعد «الشتاء يزهر». أبغى ${seats}.`;
      $("[data-msg]").textContent = text;
      book.href = wa(text);
    };
    $$("input[name=seats]").forEach((i) => i.addEventListener("change", update));
    addEventListener("pageshow", update);
    update();
  }
})();
