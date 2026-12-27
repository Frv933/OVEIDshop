// Crée la page de paiement Stripe à partir du panier.
// La clé secrète se met dans Netlify (variable STRIPE_SECRET_KEY), jamais dans ce fichier.
const ARTICLES = ["THE933", "THE933 Ovale"];
const PHOTOS = { "THE933": "/the933.jpg", "THE933 Ovale": "/the933-ovale.jpg" };
const TAILLES = ["XS", "S", "M", "L", "XL", "XXL"];
const PRIX = 1999, LIVRAISON = 300; // en centimes, livraison par t-shirt

const repondre = (data, status = 200) => Response.json(data, { status });

export default async (req) => {
  if (req.method !== "POST") return repondre({ erreur: "Méthode refusée" }, 405);
  let panier;
  try { ({ panier } = await req.json()); } catch { return repondre({ erreur: "Panier illisible" }, 400); }
  const valide = Array.isArray(panier) && panier.length > 0 && panier.length <= 20 && panier.every(a =>
    a && ARTICLES.includes(a.id) && TAILLES.includes(a.taille) && Number.isInteger(a.q) && a.q > 0 && a.q <= 10);
  if (!valide) return repondre({ erreur: "Panier invalide" }, 400);

  const nombre = panier.reduce((n, a) => n + a.q, 0);
  const site = new URL(req.url).origin;
  const f = new URLSearchParams({
    mode: "payment",
    success_url: site + "/?paiement=ok",
    cancel_url: site + "/",
    "phone_number_collection[enabled]": "true",
    "shipping_address_collection[allowed_countries][0]": "FR",
    "shipping_options[0][shipping_rate_data][type]": "fixed_amount",
    "shipping_options[0][shipping_rate_data][display_name]": "Livraison sur place",
    "shipping_options[0][shipping_rate_data][fixed_amount][amount]": LIVRAISON * nombre,
    "shipping_options[0][shipping_rate_data][fixed_amount][currency]": "eur",
  });
  panier.forEach((a, i) => {
    const l = `line_items[${i}]`;
    f.set(`${l}[price_data][currency]`, "eur");
    f.set(`${l}[price_data][unit_amount]`, PRIX);
    f.set(`${l}[price_data][product_data][name]`, `${a.id} - taille ${a.taille}`);
    f.set(`${l}[price_data][product_data][images][0]`, site + PHOTOS[a.id]);
    f.set(`${l}[quantity]`, a.q);
  });

  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` },
    body: f,
  });
  const s = await r.json();
  if (!r.ok) { console.error(s.error?.message); return repondre({ erreur: "Paiement indisponible" }, 502); }
  return repondre({ url: s.url });
};
