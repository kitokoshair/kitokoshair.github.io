/**
 * ─────────────────────────────────────────────────────────────
 *  KITOKO's HAIR — Avis clientes
 *
 *  • Le site envoie un avis (note de 1 à 5, prénom, prestation, commentaire).
 *  • L'avis est gardé « en attente » et la coiffeuse reçoit un e-mail
 *    avec deux boutons : Publier / Supprimer.
 *  • Seuls les avis publiés sont renvoyés au site (?action=reviews).
 *
 *  Stockage : propriétés du script (une par avis), aucune autorisation
 *  Google supplémentaire n'est nécessaire.
 * ─────────────────────────────────────────────────────────────
 */

const AVIS = {
  PREFIX: "rv_",
  CACHE_KEY: "reviews_public_v1",
  MAX_PER_HOUR: 30,      // garde-fou anti-spam (tous visiteurs confondus)
};

function submitReview_(d) {
  if (d.website) return { ok: true }; // robot : on fait comme si de rien n'était
  const s = function (v, max) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max); };
  const rating = Math.round(Number(d.rating));
  if (!(rating >= 1 && rating <= 5)) return { ok: false, error: "bad_rating" };
  const name = s(d.name, 40);
  if (name.length < 2) return { ok: false, error: "missing_name" };
  const comment = String(d.comment == null ? "" : d.comment).replace(/\r/g, "").trim().slice(0, 600);

  // Garde-fou : nombre d'avis reçus dans l'heure
  const cache = CacheService.getScriptCache();
  const hourKey = "rv_count_" + fmt_(new Date(), "yyyyMMddHH");
  const count = Number(cache.get(hourKey) || 0);
  if (count >= AVIS.MAX_PER_HOUR) return { ok: false, error: "busy" };
  cache.put(hourKey, String(count + 1), 3700);

  const id = Utilities.getUuid().replace(/-/g, "").slice(0, 12);
  const review = { id: id, r: rating, n: name, s: s(d.service, 80), c: comment, d: fmt_(new Date(), "yyyy-MM-dd"), st: "pending" };
  PropertiesService.getScriptProperties().setProperty(AVIS.PREFIX + id, JSON.stringify(review));
  sendOwnerReview_(review);
  return { ok: true };
}

function listReviews_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get(AVIS.CACHE_KEY);
  if (hit) return JSON.parse(hit);
  const all = PropertiesService.getScriptProperties().getProperties();
  const items = Object.keys(all).filter(function (k) { return k.indexOf(AVIS.PREFIX) === 0; })
    .map(function (k) { try { return JSON.parse(all[k]); } catch (e) { return null; } })
    .filter(function (x) { return x && x.st === "published"; })
    .sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; });
  const dist = [0, 0, 0, 0, 0];
  items.forEach(function (x) { dist[x.r - 1]++; });
  const avg = items.length ? items.reduce(function (a, x) { return a + x.r; }, 0) / items.length : 0;
  const out = {
    ok: true, count: items.length, average: Math.round(avg * 10) / 10, distribution: dist,
    reviews: items.slice(0, 60).map(function (x) { return { rating: x.r, name: x.n, service: x.s, comment: x.c, date: x.d }; }),
  };
  cache.put(AVIS.CACHE_KEY, JSON.stringify(out), 300);
  return out;
}

// Liens de l'e-mail : ?action=review_publish|review_delete&rid=…&key=…
function reviewAction_(p, action) {
  if (!p.key || p.key !== adminKey_()) return page_("Lien invalide", "<p>Ce lien de gestion n'est pas valide.</p>");
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty(AVIS.PREFIX + String(p.rid || "").replace(/[^a-z0-9]/gi, ""));
  if (!raw) return page_("Avis introuvable", "<p>Cet avis a déjà été supprimé.</p>");
  const rv = JSON.parse(raw);
  const verb = action === "publish" ? "Publier" : "Supprimer";

  if (p.go !== "1") {
    const go = scriptUrl_() + "?action=review_" + action + "&rid=" + encodeURIComponent(rv.id) + "&key=" + encodeURIComponent(p.key) + "&go=1";
    return page_(verb + " l'avis de " + esc_(rv.n) + " ?", reviewHtml_(rv) +
      (rv.st === "published" ? "<p>Cet avis est actuellement <b>publié</b> sur le site.</p>" : "") + button_(go, verb));
  }

  if (action === "publish") {
    rv.st = "published";
    props.setProperty(AVIS.PREFIX + rv.id, JSON.stringify(rv));
  } else {
    props.deleteProperty(AVIS.PREFIX + rv.id);
  }
  CacheService.getScriptCache().remove(AVIS.CACHE_KEY);
  return page_(action === "publish" ? "Avis publié" : "Avis supprimé",
    action === "publish" ? "<p>L'avis de " + esc_(rv.n) + " est maintenant visible sur le site.</p>" : "<p>L'avis a été supprimé, il n'apparaîtra pas sur le site.</p>");
}

function sendOwnerReview_(rv) {
  const base = scriptUrl_() + "?rid=" + encodeURIComponent(rv.id) + "&key=" + encodeURIComponent(adminKey_());
  mail_(ownerEmail_(), "⭐ Nouvel avis (" + rv.r + "/5) de " + rv.n,
    "<p>Une cliente a laissé un avis sur le site. Il ne sera visible qu'après ta validation.</p>" + reviewHtml_(rv) +
    "<p style='margin-top:24px'>" + button_(base + "&action=review_publish", "Publier l'avis") + "&nbsp; " + button_(base + "&action=review_delete", "Supprimer", true) + "</p>");
}

function reviewHtml_(rv) {
  const stars = "★★★★★".slice(0, rv.r) + "☆☆☆☆☆".slice(0, 5 - rv.r);
  return recapTable_([["Note", stars + " (" + rv.r + "/5)"], ["Prénom", rv.n], ["Prestation", rv.s || "—"], ["Commentaire", rv.c || "—"], ["Date", rv.d]]);
}
