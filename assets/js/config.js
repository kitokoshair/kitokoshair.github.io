/**
 * ─────────────────────────────────────────────────────────────
 *  KITOKO's HAIR — Réglages du site
 *  C'est le SEUL fichier à modifier pour personnaliser le site.
 * ─────────────────────────────────────────────────────────────
 */
window.KITOKO_CONFIG = {
  business: {
    name: "KITOKO's HAIR",
    city: "Le Mans",
    // Numéro affiché sur le site (format international pour WhatsApp, sans + ni espaces)
    phoneDisplay: "06 44 89 17 22",
    whatsapp: "33644891722",
    instagram: "kitoko_hair_officiel", // sans le @
    email: "", // laisser vide pour ne pas afficher d'e-mail
  },

  /**
   * URL de l'application Web Google Apps Script (voir README, étape 2).
   * Tant qu'elle est vide, le site tourne en MODE DÉMO :
   * tous les créneaux sont libres et aucune réservation n'est envoyée.
   */
  appsScriptUrl: "https://script.google.com/macros/s/AKfycbxa27PaAQhDbkbBQyxzPyovQv_VdxWmRE2jKLDIjwNei9o15KdnN8WxhxeiH1_n3gAy/exec",

  booking: {
    // Durée bloquée dans l'agenda pour une séance (en minutes) : 6 h
    defaultDurationMinutes: 360,
    // Pas entre deux heures d'arrivée proposées (en minutes)
    slotStepMinutes: 30,
    // Délai minimum avant un rendez-vous (en heures)
    minNoticeHours: 12,
    // Jusqu'à combien de jours à l'avance on peut réserver
    maxDaysAhead: 60,
    // Heures d'arrivée possibles par jour (0 = dimanche … 6 = samedi). null = fermé.
    // La cliente choisit librement son heure d'arrivée entre start et lastArrival ;
    // la durée estimée (6 h) est bloquée dans l'agenda à partir de cette heure, même si elle finit après.
    hours: {
      0: { start: "09:00", lastArrival: "20:00" },
      1: { start: "09:00", lastArrival: "20:00" },
      2: { start: "09:00", lastArrival: "20:00" },
      3: { start: "09:00", lastArrival: "20:00" },
      4: { start: "09:00", lastArrival: "20:00" },
      5: { start: "09:00", lastArrival: "20:00" },
      6: { start: "09:00", lastArrival: "20:00" },
    },
    // Supplément automatique pour un rendez-vous qui commence à partir de 17 h
    eveningSurcharge: { from: "17:00", amount: 10 },
    // Délai d'annulation gratuite (en heures)
    freeCancellationHours: 72,
  },

  /**
   * Acompte en ligne (facultatif).
   * enabled: false → la cliente voit le prix total et paie sur place.
   * enabled: true  → le récapitulatif affiche l'acompte et un bouton PayPal.me
   *                  pré-rempli avec le bon montant.
   */
  deposit: {
    enabled: false,
    percent: 30,
    paypalMe: "", // ex. "kitokoshair" pour https://paypal.me/kitokoshair
    lateCancellationPenaltyPercent: 5, // retenu sur l'acompte si annulation < 72 h
  },
};
