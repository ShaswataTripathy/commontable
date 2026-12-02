// Exact-quote checks shared by the sites and the data scripts.
// A quote counts only if it appears in the cited text after these changes:
// runs of whitespace become one space, curly quotes become straight, case is ignored.

export function normalise(text) {
  return String(text ?? "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// Trailing dots and wrapping quotes are often added by models when they copy a phrase.
function trimQuote(text) {
  return normalise(text).replace(/^["'\s]+|["'.\s]+$/g, "");
}

export function quoteFound(quote, sourceText) {
  const q = trimQuote(quote);
  return q.length >= 12 && normalise(sourceText).includes(q);
}
