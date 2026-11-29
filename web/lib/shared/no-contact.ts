// Mecenas rule: collectors and creators stay anonymous and never exchange contact details. The only channel is a
// brief through Mecenas. Every free text that one side writes and the other side sees (briefs, bios, information
// sheet, piece descriptions, assistant facts) goes through redactContacts(), on save and again on display.

export const CONTACT_REMOVED = "[contact details removed]";

const PATTERNS: RegExp[] = [
  // email addresses
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
  // spelled-out emails: "anna dot koch at gmail dot com", "anna (at) gmail (dot) com"
  /\b[\w+-]+(?:\s*(?:\.|\s+dot\s+)\s*[\w+-]+)*\s*(?:\(at\)|\[at\]|\s+at\s+)\s*[\w-]+\s*(?:\(dot\)|\[dot\]|\s+dot\s+)\s*[a-z]{2,}\b/gi,
  // links and bare domains (www.x.com, x.de/…, http…)
  /\b(?:https?:\/\/|www\.)\S+/gi,
  /\b[\w-]+\.(?:com|de|net|org|io|art|me|co|uk|eu|info|studio|shop|store|berlin|xyz|app|page|site|link)\b(?:\/\S*)?/gi,
  // social handles and messenger mentions with a handle
  /(?<![\w.])@[\w.]{2,}/g,
  /\b(?:insta(?:gram)?|ig|whats\s?app|telegram|signal|tiktok|facebook|fb|linkedin|snap(?:chat)?|wechat)\b\s*(?:is|:|-|–)?\s*@?[\w.+-]{3,}/gi,
];

// Phone numbers: 8+ digits with optional +, spaces, dots, dashes, brackets; not dates (12.06.2027) or year ranges.
const PHONE = /(?:\+|00)?\d[\d\s().\/-]{6,}\d/g;
const DATE = /^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/;
const YEARS = /^(?:19|20)\d\d\s*[-/]\s*(?:19|20)\d\d$/;

/** Replace anything that looks like a way to contact someone outside Mecenas. */
export function redactContacts(text: string | null | undefined): string {
  if (!text) return "";
  let out = text;
  for (const re of PATTERNS) out = out.replace(re, CONTACT_REMOVED);
  out = out.replace(PHONE, (m) => {
    const t = m.trim();
    return t.replace(/\D/g, "").length >= 8 && !DATE.test(t) && !YEARS.test(t) ? CONTACT_REMOVED : m;
  });
  return out.replace(new RegExp(`(?:${escape(CONTACT_REMOVED)}\\s*){2,}`, "g"), `${CONTACT_REMOVED} `).trim();
}

export function hasContacts(text: string | null | undefined): boolean {
  return !!text && redactContacts(text) !== text.trim();
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
