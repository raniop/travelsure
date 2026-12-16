// Link previews (WhatsApp, Facebook, Telegram...) read the page's <head> without running
// JavaScript, so every route of the SPA used to show the home page title. This Cloudflare
// Pages middleware writes the right title / description / og:* tags into the HTML per route.
// It runs only for the paths listed in public/_routes.json; everything else is served as is.

const SITE = "https://travelsure.co.il";
const LOGO =
  "https://storage.googleapis.com/gpt-engineer-file-uploads/q3iGkYfOr8SjXG6j6dVfK26pWLf1/social-images/social-1767182146432-לוגו אופיר חדש.png";

const SALES = "רכישת ביטוח נסיעות לחו״ל אונליין, עם סוכן אישי וצמוד ושירות 24/7.";
const BBQ = {
  title: "כלי לניהול קבוצות ותשלומים",
  description: "כלי לניהול תשלומים, חברים וקבוצות. ניהול פשוט ויעיל לכל האירועים שלכם.",
  image: `${SITE}/bbq-group-management.png`,
  brand: false,
};

/** Lower-case path without trailing slash -> preview text. `brand: false` = title as is. */
export const PAGES = {
  "/foreigners": {
    title: "ביטוח עובדים זרים",
    description: "טופס דיגיטלי להצעת ביטוח בריאות לעובדים זרים ולהצהרת בריאות. ממלאים פעם אחת — ושולחים מסודר.",
  },
  "/tourists": {
    title: "ביטוח תיירים בישראל",
    description:
      "טופס דיגיטלי להצעת ביטוח בריאות לתיירים בישראל ולהצהרת בריאות. Health insurance for tourists in Israel — apply online.",
  },
  "/annual": {
    title: "ביטוח נסיעות שנתי",
    description: "פוליסה לשנה שלמה לאנשי עסקים — הצעה והצהרת בריאות בתהליך דיגיטלי קצר, במקום מילוי PDF וסריקה.",
  },
  "/insurance-proposal": {
    title: "הצעה לביטוח נסיעות לחו״ל",
    description: "תהליך דיגיטלי קצר: ממלאים פעם אחת ומקבלים את טופס הראל הרשמי מוכן.",
  },
  "/purchase-v2": {
    title: "רכישת ביטוח נסיעות לחו״ל",
    description: "מזינים תעודת זהות, מסמנים מי נוסע — וממשיכים ישר להראל עם הפרטים של כל הנוסעים.",
  },
  "/purchase": { title: "רכישת ביטוח נסיעות לחו״ל", description: SALES },
  "/buyinsnew": { title: "רכישת ביטוח נסיעות לחו״ל", description: SALES },
  "/travel-policy": {
    title: "ביטוח נסיעות לחו״ל · הגעת לאופיר",
    description: "המקום הכי בריא לרכישת ביטוח נסיעות לחו״ל.",
  },
  "/claim": {
    title: "הגשת תביעה",
    description:
      "הגשת תביעת ביטוח נסיעות לחו״ל באופן דיגיטלי — ביטול נסיעה, הוצאות רפואיות, כבודה וקיצור נסיעה. אופיר ושות׳ סוכנות לביטוח.",
  },
  "/verify-identity": {
    title: "הזדהות למבוטחים קיימים",
    description: "הזינו את הפרטים שלכם לאימות — אופיר ושות׳ סוכנות לביטוח.",
  },
  "/forms": {
    title: "מרכז הטפסים",
    description: "כל הטפסים והפוליסות הרשמיים של הראל, מסודרים לפי קטגוריה.",
  },
  "/services": {
    title: "השירותים שלנו",
    description: "ביטוח נסיעות לחו״ל, ביטוח רכב, דירה ועסקים — עם סוכן אישי וצמוד.",
  },
  "/services/travel": {
    title: "ביטוח נסיעות לחו״ל",
    description: "טסו בראש שקט עם כיסוי מקיף לכל מצב. הגנה מלאה לכם ולמשפחתכם בכל יעד בעולם.",
  },
  "/services/car": {
    title: "ביטוח רכב",
    description: "כיסוי מקיף לרכב שלכם במחירים תחרותיים. הגנה מלאה לכל מצב עם שירות אישי ומקצועי.",
  },
  "/services/home": {
    title: "ביטוח דירה",
    description: "הגנה מלאה על הבית שלכם ותכולתו. ביטוח דירה מקיף ומותאם אישית.",
  },
  "/services/business": {
    title: "ביטוח עסקים",
    description: "פתרונות ביטוח מקיפים ומותאמים אישית לעסקים בכל גודל.",
  },
  "/about": {
    title: "אודות אופיר ושות׳",
    description: "הסיפור של אופיר ושות׳ סוכנות לביטוח — ביטוח נסיעות לחו״ל, עסקים, דירות ורכב.",
  },
  "/contact": { title: "צור קשר", description: "דברו איתנו — אופיר ושות׳ סוכנות לביטוח." },
  "/faq": {
    title: "שאלות נפוצות",
    description: "תשובות לשאלות נפוצות על ביטוח נסיעות לחו״ל ועל השירות שלנו.",
  },
  "/privacy-policy": {
    title: "מדיניות פרטיות",
    description: "מדיניות הפרטיות של אופיר ושות׳ סוכנות לביטוח.",
  },
  "/biz/agency": {
    title: "פורטל סוכנים · TravelSure Business",
    description: "ביטוח לנוסע, לקוחות עסקיים ודוחות — במקום אחד.",
    brand: false,
  },
  "/biz/manage": {
    title: "TravelSure Business · ניהול",
    description: "ניהול העובדים והנסיעות של החברה.",
    brand: false,
  },
  "/biz": {
    title: "טסים לעבודה? אנחנו מבטחים. | TravelSure Business",
    description: "החברה מבטחת כל נסיעת עבודה. נכנסים עם קוד החברה, פותחים נסיעה ומקבלים אישור ביטוח.",
    brand: false,
  },
  "/bbq": BBQ,
  "/on-the-fire": BBQ,
};

/** Longest listed prefix wins, so /biz/agency/clients -> /biz/agency and /biz/nova -> /biz. */
export function metaFor(pathname) {
  let p = pathname;
  try {
    p = decodeURI(pathname);
  } catch {
    /* keep raw */
  }
  p = p.toLowerCase().replace(/\/+$/, "") || "/";
  for (let cur = p; cur && cur !== "/"; cur = cur.slice(0, cur.lastIndexOf("/"))) {
    if (Object.prototype.hasOwnProperty.call(PAGES, cur)) return { path: cur, ...PAGES[cur] };
  }
  return null;
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Replace (or add) the title and the preview meta tags in a full HTML page. */
export function applyShareMeta(html, meta) {
  const ogTitle = meta.brand === false ? meta.title : `${meta.title} | TravelSure`;
  const docTitle = meta.brand === false ? meta.title : `${ogTitle} · אופיר ושות׳`;
  const image = meta.image || LOGO;
  const tags = [
    ["name", "description", meta.description],
    ["property", "og:type", "website"],
    ["property", "og:url", SITE + meta.path],
    ["property", "og:title", ogTitle],
    ["property", "og:description", meta.description],
    ["property", "og:image", image],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:title", ogTitle],
    ["name", "twitter:description", meta.description],
    ["name", "twitter:image", image],
  ];

  let out = html;
  const titleTag = `<title>${esc(docTitle)}</title>`;
  out = /<title>[\s\S]*?<\/title>/i.test(out)
    ? out.replace(/<title>[\s\S]*?<\/title>/i, () => titleTag)
    : out.replace(/<\/head>/i, () => `  ${titleTag}\n</head>`);

  for (const [attr, key, value] of tags) {
    const tag = `<meta ${attr}="${key}" content="${esc(value)}" />`;
    const re = new RegExp(`<meta\\b[^>]*\\b(?:name|property)\\s*=\\s*"${key.replace(/[:.]/g, "\\$&")}"[^>]*>`, "gi");
    let first = true;
    if (re.test(out)) {
      // keep one tag (the first) with the new value, drop duplicates
      out = out.replace(re, () => {
        if (!first) return "";
        first = false;
        return tag;
      });
    } else {
      out = out.replace(/<\/head>/i, () => `  ${tag}\n</head>`);
    }
  }
  return out;
}

// Short address for the Olamit install page (Rani 2026-12-16). public/_redirects was ignored by Pages, so it is done here.
const OLAMIT_INSTALL = "http://109.226.23.217/olamit2026/";

export async function onRequest(context) {
  const { request } = context;
  if (new URL(request.url).pathname.replace(/\/+$/, "").toLowerCase() === "/olamit") {
    return new Response(null, { status: 302, headers: { Location: OLAMIT_INSTALL, "Cache-Control": "no-store" } });
  }
  const res = await context.next();
  if (request.method !== "GET" || res.status !== 200) return res;
  if (!(res.headers.get("content-type") || "").includes("text/html")) return res;

  let meta = null;
  try {
    meta = metaFor(new URL(request.url).pathname);
  } catch {
    meta = null;
  }
  if (!meta) return res;

  const html = await res.text();
  let out = html;
  try {
    out = applyShareMeta(html, meta);
  } catch {
    out = html;
  }
  const headers = new Headers(res.headers);
  headers.delete("content-length");
  headers.delete("etag");
  return new Response(out, { status: res.status, statusText: res.statusText, headers });
}
