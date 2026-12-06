// Destinations offered while typing "לאן?" / "יעד" (employee, manager and agency screens).
// The chosen text is "עיר, מדינה" on purpose: Harel's file needs a region, and the office's map
// (HarelDestinationMap in the API / Olamit) recognises COUNTRIES, not cities - "רומא" alone would be
// flagged "לא זוהה", "רומא, איטליה" goes out as אירופה. So every country name below is one the map knows.

type Row = [city: string, country: string, aliases?: string];

// country entries (city = "") are offered too, so "איט" brings איטליה first and then its cities.
// Grouped by Harel's destination region (the same regions the office's map sends: אירופה = 2 ...), named in English
// for the English insurance confirmation.
const BLOCKS: [region: string, rows: Row[]][] = [
  ["USA", [ // ארצות הברית
  ["", "ארצות הברית", "usa,us,america,united states,ארהב,אמריקה"],
  ["ניו יורק", "ארצות הברית", "new york,nyc,ניויורק,מנהטן"], ["בוסטון", "ארצות הברית", "boston"], ["וושינגטון", "ארצות הברית", "washington,dc,ושינגטון"],
  ["שיקגו", "ארצות הברית", "chicago"], ["לוס אנג'לס", "ארצות הברית", "los angeles,la,לוס אנגלס"], ["סן פרנסיסקו", "ארצות הברית", "san francisco,sf"],
  ["סן חוזה", "ארצות הברית", "san jose,silicon valley,עמק הסיליקון"], ["סיאטל", "ארצות הברית", "seattle"], ["מיאמי", "ארצות הברית", "miami"],
  ["אורלנדו", "ארצות הברית", "orlando"], ["לאס וגאס", "ארצות הברית", "las vegas,וגאס"], ["אטלנטה", "ארצות הברית", "atlanta"],
  ["דאלאס", "ארצות הברית", "dallas,דלאס"], ["יוסטון", "ארצות הברית", "houston"], ["אוסטין", "ארצות הברית", "austin"], ["דנבר", "ארצות הברית", "denver"],
  ["פילדלפיה", "ארצות הברית", "philadelphia"], ["ניו ג'רזי", "ארצות הברית", "new jersey,ניו גרזי"], ["סן דייגו", "ארצות הברית", "san diego"],
  ["פיניקס", "ארצות הברית", "phoenix"], ["דטרויט", "ארצות הברית", "detroit"], ["מיניאפוליס", "ארצות הברית", "minneapolis"],
  ]], ["Canada", [ // קנדה
  ["", "קנדה", "canada"], ["טורונטו", "קנדה", "toronto"], ["מונטריאול", "קנדה", "montreal"], ["ונקובר", "קנדה", "vancouver"], ["אוטווה", "קנדה", "ottawa"],
  ]], ["Europe", [ // אירופה
  ["", "אנגליה", "england,uk,united kingdom,britain,בריטניה"], ["לונדון", "אנגליה", "london"], ["מנצ'סטר", "אנגליה", "manchester"], ["בירמינגהם", "אנגליה", "birmingham"],
  ["", "סקוטלנד", "scotland"], ["אדינבורו", "סקוטלנד", "edinburgh"], ["גלזגו", "סקוטלנד", "glasgow"],
  ["", "אירלנד", "ireland"], ["דבלין", "אירלנד", "dublin"],
  ["", "צרפת", "france"], ["פריז", "צרפת", "paris,פריס"], ["ניס", "צרפת", "nice"], ["ליון", "צרפת", "lyon"], ["מרסיי", "צרפת", "marseille"], ["טולוז", "צרפת", "toulouse"],
  ["", "גרמניה", "germany"], ["ברלין", "גרמניה", "berlin"], ["מינכן", "גרמניה", "munich,munchen"], ["פרנקפורט", "גרמניה", "frankfurt"], ["המבורג", "גרמניה", "hamburg"],
  ["דיסלדורף", "גרמניה", "dusseldorf"], ["קלן", "גרמניה", "cologne,koln"], ["שטוטגרט", "גרמניה", "stuttgart"],
  ["", "איטליה", "italy"], ["רומא", "איטליה", "rome,roma"], ["מילאנו", "איטליה", "milan,milano"], ["ונציה", "איטליה", "venice"], ["פירנצה", "איטליה", "florence"],
  ["נאפולי", "איטליה", "naples"], ["טורינו", "איטליה", "turin,torino"], ["בולוניה", "איטליה", "bologna"],
  ["", "ספרד", "spain"], ["מדריד", "ספרד", "madrid"], ["ברצלונה", "ספרד", "barcelona"], ["מלגה", "ספרד", "malaga"], ["ולנסיה", "ספרד", "valencia"],
  ["", "פורטוגל", "portugal"], ["ליסבון", "פורטוגל", "lisbon"], ["פורטו", "פורטוגל", "porto"],
  ["", "הולנד", "netherlands,holland"], ["אמסטרדם", "הולנד", "amsterdam"], ["רוטרדם", "הולנד", "rotterdam"], ["איינדהובן", "הולנד", "eindhoven,איינדהוון"], ["האג", "הולנד", "the hague"],
  ["", "בלגיה", "belgium"], ["בריסל", "בלגיה", "brussels"], ["אנטוורפן", "בלגיה", "antwerp"],
  ["", "שוויץ", "switzerland"], ["ציריך", "שוויץ", "zurich"], ["ז'נבה", "שוויץ", "geneva,גנבה"], ["באזל", "שוויץ", "basel"],
  ["", "אוסטריה", "austria"], ["וינה", "אוסטריה", "vienna,wien,ווינה"], ["זלצבורג", "אוסטריה", "salzburg"],
  ["", "יוון", "greece"], ["אתונה", "יוון", "athens"], ["סלוניקי", "יוון", "thessaloniki"], ["כרתים", "יוון", "crete"], ["רודוס", "יוון", "rhodes"],
  ["", "קפריסין", "cyprus"], ["לרנקה", "קפריסין", "larnaca"], ["לימסול", "קפריסין", "limassol"], ["פאפוס", "קפריסין", "paphos"], ["ניקוסיה", "קפריסין", "nicosia"],
  ["", "טורקיה", "turkey,turkiye"], ["איסטנבול", "טורקיה", "istanbul"], ["אנטליה", "טורקיה", "antalya"],
  ["", "צ'כיה", "czechia,czech,czech republic"], ["פראג", "צ'כיה", "prague"],
  ["", "הונגריה", "hungary"], ["בודפשט", "הונגריה", "budapest"],
  ["", "פולין", "poland"], ["ורשה", "פולין", "warsaw"], ["קרקוב", "פולין", "krakow"],
  ["", "רומניה", "romania"], ["בוקרשט", "רומניה", "bucharest"],
  ["", "בולגריה", "bulgaria"], ["סופיה", "בולגריה", "sofia"], ["בורגס", "בולגריה", "burgas"],
  ["", "קרואטיה", "croatia"], ["זאגרב", "קרואטיה", "zagreb"], ["דוברובניק", "קרואטיה", "dubrovnik"],
  ["", "סרביה", "serbia"], ["בלגרד", "סרביה", "belgrade"],
  ["", "סלובקיה", "slovakia"], ["ברטיסלבה", "סלובקיה", "bratislava"],
  ["", "סלובניה", "slovenia"], ["ליובליאנה", "סלובניה", "ljubljana"],
  ["", "דנמרק", "denmark"], ["קופנהגן", "דנמרק", "copenhagen"],
  ["", "שוודיה", "sweden"], ["שטוקהולם", "שוודיה", "stockholm"],
  ["", "נורווגיה", "norway"], ["אוסלו", "נורווגיה", "oslo"],
  ["", "פינלנד", "finland"], ["הלסינקי", "פינלנד", "helsinki"],
  ["", "איסלנד", "iceland"], ["רייקיאוויק", "איסלנד", "reykjavik"],
  ["", "מלטה", "malta"], ["", "לוקסמבורג", "luxembourg"], ["", "מונקו", "monaco"],
  ["", "ליטא", "lithuania"], ["וילנה", "ליטא", "vilnius"], ["", "לטביה", "latvia"], ["ריגה", "לטביה", "riga"], ["", "אסטוניה", "estonia"], ["טאלין", "אסטוניה", "tallinn"],
  ["", "גאורגיה", "georgia,גיאורגיה"], ["טביליסי", "גאורגיה", "tbilisi"], ["בטומי", "גאורגיה", "batumi"],
  ["", "ארמניה", "armenia"], ["ירוואן", "ארמניה", "yerevan"], ["", "אזרבייג'ן", "azerbaijan"], ["באקו", "אזרבייג'ן", "baku"],
  ["", "אוקראינה", "ukraine"], ["קייב", "אוקראינה", "kyiv,kiev"], ["", "רוסיה", "russia"], ["מוסקבה", "רוסיה", "moscow"],
  ]], ["Asia", [ // אסיה והמפרץ
  ["", "איחוד האמירויות", "uae,emirates,אמירויות"], ["דובאי", "איחוד האמירויות", "dubai"], ["אבו דאבי", "איחוד האמירויות", "abu dhabi"],
  ["", "בחריין", "bahrain"], ["מנאמה", "בחריין", "manama"], ["", "ירדן", "jordan"], ["עמאן", "ירדן", "amman"],
  ["", "קטאר", "qatar"], ["דוחה", "קטאר", "doha"], ["", "ערב הסעודית", "saudi arabia,סעודיה"], ["ריאד", "ערב הסעודית", "riyadh"],
  ["", "תאילנד", "thailand"], ["בנגקוק", "תאילנד", "bangkok"], ["פוקט", "תאילנד", "phuket"], ["קו סמוי", "תאילנד", "koh samui,קוסמוי"],
  ["", "יפן", "japan"], ["טוקיו", "יפן", "tokyo"], ["אוסקה", "יפן", "osaka"],
  ["", "סין", "china"], ["בייג'ינג", "סין", "beijing"], ["שנגחאי", "סין", "shanghai"], ["שנזן", "סין", "shenzhen"], ["גואנגג'ואו", "סין", "guangzhou"],
  ["", "הונג קונג", "hong kong"],
  ["", "הודו", "india"], ["ניו דלהי", "הודו", "new delhi,delhi,דלהי"], ["מומבאי", "הודו", "mumbai,bombay"], ["בנגלור", "הודו", "bangalore,bengaluru"],
  ["", "סינגפור", "singapore"], ["", "דרום קוריאה", "south korea,korea,קוריאה"], ["סיאול", "דרום קוריאה", "seoul"],
  ["", "טייוואן", "taiwan"], ["טאיפיי", "טייוואן", "taipei"], ["", "פיליפינים", "philippines"], ["מנילה", "פיליפינים", "manila"],
  ["", "מלזיה", "malaysia"], ["קואלה לומפור", "מלזיה", "kuala lumpur"], ["", "אינדונזיה", "indonesia"], ["ג'קרטה", "אינדונזיה", "jakarta"], ["באלי", "אינדונזיה", "bali"],
  ["", "וייטנאם", "vietnam"], ["הו צ'י מין", "וייטנאם", "ho chi minh,saigon,סייגון"], ["האנוי", "וייטנאם", "hanoi"],
  ["", "נפאל", "nepal"], ["קטמנדו", "נפאל", "kathmandu"], ["", "קזחסטן", "kazakhstan"], ["אלמטי", "קזחסטן", "almaty"], ["", "אוזבקיסטן", "uzbekistan"], ["טשקנט", "אוזבקיסטן", "tashkent"],
  ]], ["Australia", [ // אוסטרליה וניו זילנד
  ["", "אוסטרליה", "australia"], ["סידני", "אוסטרליה", "sydney"], ["מלבורן", "אוסטרליה", "melbourne"], ["", "ניו זילנד", "new zealand"], ["אוקלנד", "ניו זילנד", "auckland"],
  ]], ["Central & South America", [ // מרכז ודרום אמריקה
  ["", "מקסיקו", "mexico"], ["מקסיקו סיטי", "מקסיקו", "mexico city"], ["קנקון", "מקסיקו", "cancun"],
  ["", "ברזיל", "brazil"], ["סאו פאולו", "ברזיל", "sao paulo"], ["ריו דה ז'ניירו", "ברזיל", "rio de janeiro,ריו"],
  ["", "ארגנטינה", "argentina"], ["בואנוס איירס", "ארגנטינה", "buenos aires"], ["", "צ'ילה", "chile"], ["סנטיאגו", "צ'ילה", "santiago"],
  ["", "פרו", "peru"], ["לימה", "פרו", "lima"], ["", "קולומביה", "colombia"], ["בוגוטה", "קולומביה", "bogota"], ["", "פנמה", "panama"], ["", "קוסטה ריקה", "costa rica"],
  ]], ["Africa", [ // אפריקה
  ["", "מצרים", "egypt"], ["קהיר", "מצרים", "cairo"], ["", "מרוקו", "morocco"], ["מרקש", "מרוקו", "marrakech"], ["קזבלנקה", "מרוקו", "casablanca"],
  ["", "דרום אפריקה", "south africa"], ["יוהנסבורג", "דרום אפריקה", "johannesburg"], ["קייפטאון", "דרום אפריקה", "cape town"],
  ["", "קניה", "kenya"], ["ניירובי", "קניה", "nairobi"], ["", "ניגריה", "nigeria"], ["לאגוס", "ניגריה", "lagos"], ["", "גאנה", "ghana"], ["אקרה", "גאנה", "accra"],
  ["", "אתיופיה", "ethiopia"], ["אדיס אבבה", "אתיופיה", "addis ababa"], ["", "רואנדה", "rwanda"], ["קיגאלי", "רואנדה", "kigali"],
  ]],
];
const ROWS: Row[] = BLOCKS.flatMap(([, rows]) => rows);

/** Lower case, letters and digits only: "ניו-יורק" = "ניו יורק" = ניויורק, לוס אנג'לס = לוס אנגלס. */
export const normDest = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

type Entry = { label: string; city: string; country: string; main: string[]; words: string[]; countryKey: string; alias: string[] };

const ENTRIES: Entry[] = ROWS.map(([city, country, aliases]) => {
  const own = city || country;
  const alias = (aliases ?? "").split(",").map((a) => a.trim()).filter(Boolean);
  return {
    label: city ? `${city}, ${country}` : country,
    city, country,
    main: [own, ...alias].map(normDest),
    words: [own, ...alias].flatMap((n) => n.split(/\s+/)).map(normDest).filter((w) => w.length > 1),
    countryKey: normDest(country),
    alias,
  };
});

/** Up to `max` labels for what was typed: name or alias starts with it, then a word of it, then the country's cities. */
export function suggestDest(typed: string, max = 6): string[] {
  const q = normDest(typed.split(",")[0] ?? "");
  if (!q) return [];
  const scored: { e: Entry; s: number }[] = [];
  for (const e of ENTRIES) {
    let s = 9;
    if (e.main.some((k) => k.startsWith(q))) s = 0;   // city or country by the list's order: "רומ" = רומא before רומניה
    else if (e.words.some((k) => k.startsWith(q))) s = 2;
    else if (e.city && e.countryKey.startsWith(q)) s = 3;
    if (s < 9) scored.push({ e, s });
  }
  scored.sort((a, b) => a.s - b.s);
  return scored.slice(0, max).map((x) => x.e.label);
}

/** "רומא" typed and left as is -> "רומא, איטליה" (only when the name means exactly one place). */
export function completeDest(typed: string): string {
  const t = typed.trim();
  if (!t || t.includes(",")) return typed;
  const q = normDest(t);
  const hits = ENTRIES.filter((e) => e.main.includes(q));
  return hits.length === 1 ? hits[0].label : typed;
}

/** Region of each country (English, as on the confirmation). */
const REGION = new Map<string, string>(BLOCKS.flatMap(([region, rows]) => rows.map(([, country]) => [normDest(country), region] as [string, string])));
const titleEn = (s: string) => (!s.includes(" ") && s.length <= 3 ? s.toUpperCase() : s.split(" ").map((w) => w[0].toUpperCase() + w.slice(1)).join(" "));   // usa -> USA, new york -> New York
const englishOf = (e: Entry | undefined) => {
  const a = e?.alias.find((x) => /^[a-z]/.test(x));
  return a ? titleEn(a) : undefined;
};

/** The trip's destination for the English confirmation: "Rome, Italy" + its region ("Europe"), or null when the text is not
 *  one of the places above (typed freely) - then the confirmation shows it as typed, without a region. */
export function destEnglish(destination: string): { place: string; region: string } | null {
  const parts = destination.split(",").map((x) => x.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const countryPart = normDest(parts[parts.length - 1]);
  const country = ENTRIES.find((e) => !e.city && e.main.includes(countryPart));
  const place = parts.length > 1 ? ENTRIES.find((e) => e.city && e.countryKey === country?.countryKey && e.main.includes(normDest(parts[0]))) : undefined;
  const only = parts.length === 1 ? ENTRIES.filter((e) => e.main.includes(countryPart)) : [];
  const hit = place ?? (only.length === 1 ? only[0] : undefined);
  const c = country ?? (hit ? ENTRIES.find((e) => !e.city && e.countryKey === hit.countryKey) : undefined);
  const region = c ? REGION.get(c.countryKey) : undefined;
  if (!c || !region) return null;
  const cityEn = hit?.city ? englishOf(hit) : undefined;
  const countryEn = englishOf(c);
  if (!countryEn) return null;
  return { place: cityEn ? `${cityEn}, ${countryEn}` : countryEn, region };
}
