/* ─────────────────────────────────────────────────────────────
   KITOKO's HAIR — Avis clientes
   Affiche les avis publiés (note moyenne, répartition, derniers avis)
   et envoie les nouveaux avis au script Google, où la coiffeuse
   les valide avant publication.
   ───────────────────────────────────────────────────────────── */
(() => {
  const root = document.querySelector("[data-avis]");
  if (!root) return;
  const CFG = window.KITOKO_CONFIG || {};
  const url = CFG.appsScriptUrl;
  const $ = (s) => root.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>';
  const stars = (n) => `<span class="stars" role="img" aria-label="${n} sur 5">${[1, 2, 3, 4, 5].map((i) => `<span class="${i <= Math.round(n) ? "on" : ""}">${STAR}</span>`).join("")}</span>`;
  const months = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const dateFr = (ymd) => { const [y, m, d] = String(ymd).split("-").map(Number); return d ? `${d} ${months[m - 1]} ${y}` : ""; };
  const fr1 = (x) => x.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  /* ── Affichage ── */
  let all = [], shown = 0;
  const PAGE = 6;

  const cta = `<a class="btn btn--small avis__cta" href="#avis-form">Donner mon avis</a>`;
  function renderSummary(d) {
    const box = $("[data-avis-summary]");
    if (!d.count) {
      box.innerHTML = `<p class="avis__empty"><strong>Pas encore d'avis publié.</strong><br>Soyez la première à partager votre expérience !</p>${cta}`;
      return;
    }
    const max = Math.max(...d.distribution, 1);
    box.innerHTML = `
      <div class="avis__score">
        <div class="avis__avg">${fr1(d.average)}<small> / 5</small></div>
        ${stars(d.average)}
        <div class="avis__total">${d.count} avis</div>
      </div>
      <div class="avis__dist">${[5, 4, 3, 2, 1].map((n) => `
        <div><span>${n} ★</span><i><b style="width:${(d.distribution[n - 1] / max) * 100}%"></b></i><span>${d.distribution[n - 1]}</span></div>`).join("")}
      </div>${cta}`;
  }

  function renderMore() {
    const list = $("[data-avis-list]");
    const next = all.slice(shown, shown + PAGE);
    list.insertAdjacentHTML("beforeend", next.map((r) => `
      <article class="avis-card">
        <div class="avis-card__head">${stars(r.rating)}<span class="avis-card__name">${esc(r.name)}</span></div>
        <div class="avis-card__meta">${[r.service && esc(r.service), dateFr(r.date)].filter(Boolean).join(" · ")}</div>
        ${r.comment ? `<p>${esc(r.comment)}</p>` : ""}
      </article>`).join(""));
    shown += next.length;
    $("[data-avis-more]").hidden = shown >= all.length;
  }

  async function load() {
    if (!url) { renderSummary({ count: 0 }); return; }
    try {
      const res = await fetch(`${url}?action=reviews`, { redirect: "follow" });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error || "reviews");
      renderSummary(d);
      all = d.reviews || []; shown = 0; $("[data-avis-list]").replaceChildren();
      renderMore();
    } catch (e) {
      $("[data-avis-summary]").innerHTML = `<p class="avis__empty">Les avis ne peuvent pas être affichés pour le moment.</p>`;
    }
  }
  $("[data-avis-more]").addEventListener("click", renderMore);

  /* ── Formulaire ── */
  const form = $("[data-avis-form]");
  const labels = ["", "Décevant", "Moyen", "Bien", "Très bien", "Excellent"];
  const ratingLabel = $("[data-avis-rating-label]");
  form.querySelectorAll('input[name="rating"]').forEach((r) => r.addEventListener("change", () => {
    ratingLabel.textContent = `${r.value} / 5 · ${labels[r.value]}`;
  }));
  const count = $("[data-avis-count]");
  form.comment.addEventListener("input", () => { count.textContent = `${form.comment.value.length} / 600`; });

  // Liste des prestations (catalogue du site)
  const CAT = window.KITOKO_SERVICES;
  if (CAT) {
    const sel = $("[data-avis-service]");
    CAT.groups.forEach((g) => {
      const fams = CAT.families.filter((f) => f.group === g.id);
      if (!fams.length) return;
      const og = document.createElement("optgroup"); og.label = g.label;
      fams.forEach((f) => { const o = document.createElement("option"); o.value = o.textContent = f.name; og.append(o); });
      sel.append(og);
    });
  }

  const errorBox = $("[data-avis-error]");
  const fail = (msg) => { errorBox.textContent = msg; errorBox.hidden = false; };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorBox.hidden = true;
    const rating = Number((form.querySelector('input[name="rating"]:checked') || {}).value || 0);
    const name = form.elements["name"].value.trim();
    if (!rating) return fail("Choisissez une note de 1 à 5 étoiles.");
    if (name.length < 2) { form.elements["name"].focus(); return fail("Indiquez votre prénom."); }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = "Envoi…";
    const payload = { action: "review", rating, name, service: form.service.value, comment: form.comment.value.trim(), website: form.website.value };
    try {
      let ok = true;
      if (url) {
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload), redirect: "follow" });
        const d = await res.json();
        ok = d.ok;
        if (!ok && d.error === "busy") throw new Error("busy");
      }
      if (!ok) throw new Error("server");
      form.innerHTML = `<div class="avis__thanks" role="status"><strong>Merci ${esc(name)} !</strong>Votre avis a bien été envoyé. Il apparaîtra sur le site dès que la coiffeuse l'aura validé.</div>`;
    } catch (err) {
      btn.disabled = false; btn.textContent = "Envoyer mon avis";
      fail(err.message === "busy" ? "Beaucoup d'avis en ce moment : réessayez dans un moment." : "L'envoi n'a pas fonctionné. Vérifiez votre connexion et réessayez.");
    }
  });

  load();
})();
