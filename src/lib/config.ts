/** Formulaire (Tally.so, gratuit) qui récolte les e-mails de la liste d'attente Premium. */
export const WAITLIST_URL = "https://tally.so/r/jaOz09";

/** Ton numéro WhatsApp pro, format international sans "+" ni espaces : 241 suivi de ton numéro. */
export const SUPPORT_WHATSAPP = "077244998";

export function whatsappLink(message?: string) {
  const base = `https://wa.me/${SUPPORT_WHATSAPP}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}