export type A11yResult = { id: string; result: "fail" | "pass" | "unknown"; detail: string };

/** Rule checker over generated markup / synthetic samples (no headless browser). */
export function checkA11ySample(sampleId: string, html: string): A11yResult {
  switch (sampleId) {
    case "low-contrast-text":
      return contrastFail(html, 4.5, sampleId);
    case "low-contrast-large-text":
      return contrastFail(html, 3, sampleId);
    case "large-text-3to1":
      return contrastPassAtLeast(html, 3, sampleId);
    case "outline-none-without-focus":
      return /outline-none/.test(html) && !/focus:/.test(html)
        ? fail(sampleId, "outline-none without focus style")
        : pass(sampleId);
    case "button-no-name":
      return /<button(\s[^>]*)?>\s*<\/button>/.test(html) || /<button[^>]*>\s*<svg/.test(html)
        ? fail(sampleId, "button without accessible name")
        : hasName(html, "button")
          ? pass(sampleId)
          : fail(sampleId, "button without accessible name");
    case "img-missing-alt":
      return /<img(?![^>]*\balt=)/.test(html) ? fail(sampleId, "img missing alt") : pass(sampleId);
    case "input-no-label":
      return /<input(?![^>]*(aria-label|id=))/.test(html) && !/<label/.test(html)
        ? fail(sampleId, "input without label")
        : pass(sampleId);
    case "icon-button-no-name":
      return /<button[^>]*>\s*<svg/.test(html) && !/aria-label=/.test(html)
        ? fail(sampleId, "icon button without name")
        : pass(sampleId);
    case "placeholder-only":
      return /placeholder=/.test(html) && !/<label/.test(html) && !/aria-label=/.test(html)
        ? fail(sampleId, "placeholder-only field")
        : pass(sampleId);
    case "empty-link":
      return /<a(\s[^>]*)?>\s*<\/a>/.test(html) ? fail(sampleId, "empty link") : pass(sampleId);
    case "positive-tabindex":
      return /tabindex=["']?[1-9]/.test(html) ? fail(sampleId, "positive tabindex") : pass(sampleId);
    case "heading-skip":
      return /<h1[\s>][\s\S]*<h3[\s>]/.test(html) && !/<h2[\s>]/.test(html)
        ? fail(sampleId, "heading level skip")
        : pass(sampleId);
    case "duplicate-id":
      return hasDuplicateIds(html) ? fail(sampleId, "duplicate id") : pass(sampleId);
    case "aria-hidden-focusable":
      return /aria-hidden=["']?true["']?[^>]*tabindex|tabindex[^>]*aria-hidden=["']?true/.test(html)
        ? fail(sampleId, "aria-hidden focusable")
        : pass(sampleId);
    case "button-in-button":
      return /<button[\s\S]*<button/.test(html) ? fail(sampleId, "nested button") : pass(sampleId);
    case "select-no-name":
      return /<select(?![^>]*(aria-label|id=))/.test(html) && !/<label/.test(html)
        ? fail(sampleId, "select without name")
        : pass(sampleId);
    case "link-no-name":
      return /<a(\s[^>]*)?>\s*(<img[^>]*>)?\s*<\/a>/.test(html) && !/aria-label=/.test(html)
        ? fail(sampleId, "link without name")
        : pass(sampleId);
    case "table-header-missing":
      return /<table[\s\S]*<\/table>/.test(html) && !/<th[\s>]/.test(html)
        ? fail(sampleId, "table without headers")
        : pass(sampleId);
    case "role-button-no-keyboard":
      return /role=["']button["']/.test(html) && !/tabindex=/.test(html) && !/<button/.test(html)
        ? fail(sampleId, "role=button without keyboard")
        : pass(sampleId);
    case "svg-no-title":
      return /<svg(?![^>]*aria-label)(?![^>]*role=["']img["'])[\s\S]*?<\/svg>/.test(html) &&
        !/<title>/.test(html)
        ? fail(sampleId, "svg without title")
        : pass(sampleId);
    case "gradient-contrast-unknown":
      return { id: sampleId, result: "unknown", detail: "gradient contrast cannot be judged" };
    default:
      return { id: sampleId, result: "unknown", detail: "unrecognized sample" };
  }
}

function fail(id: string, detail: string): A11yResult {
  return { id, result: "fail", detail };
}
function pass(id: string): A11yResult {
  return { id, result: "pass", detail: "ok" };
}

function hasName(html: string, tag: string): boolean {
  const re = new RegExp(`<${tag}[^>]*(aria-label=|>[^<]+</${tag}>)`);
  return re.test(html);
}

function hasDuplicateIds(html: string): boolean {
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((m) => m[1]!);
  return new Set(ids).size !== ids.length;
}

function parseContrast(html: string): number | null {
  const m = html.match(/data-contrast=["']?([0-9.]+)/);
  return m ? Number(m[1]) : null;
}

function contrastFail(html: string, min: number, id: string): A11yResult {
  const c = parseContrast(html);
  if (c == null) return fail(id, "missing contrast data");
  return c < min ? fail(id, `contrast ${c} < ${min}`) : pass(id);
}

function contrastPassAtLeast(html: string, min: number, id: string): A11yResult {
  const c = parseContrast(html);
  if (c == null) return fail(id, "missing contrast data");
  // Correct result: must NOT report error when ratio >= 3
  return c >= min ? pass(id) : fail(id, `contrast ${c} < ${min}`);
}

export const A11Y_SAMPLE_IDS = [
  "low-contrast-text",
  "low-contrast-large-text",
  "outline-none-without-focus",
  "button-no-name",
  "img-missing-alt",
  "input-no-label",
  "icon-button-no-name",
  "placeholder-only",
  "empty-link",
  "positive-tabindex",
  "heading-skip",
  "duplicate-id",
  "aria-hidden-focusable",
  "button-in-button",
  "select-no-name",
  "link-no-name",
  "table-header-missing",
  "role-button-no-keyboard",
  "svg-no-title",
  "gradient-contrast-unknown",
] as const;
