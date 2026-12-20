// Retired question ids, each mapped to the question that replaced it.
//
// The progress ledger keys a crew member's history by question id. When a
// question leaves the bank, its history would be orphaned: still stored, but
// on no card, in no bar and in no weak-spot list (audit F-01). An alias moves
// that history onto the replacement - the ledger merges the tallies - so it
// keeps counting.
//
// THE RULE: retiring an id needs an alias here, in the same change. CI holds
// it: knownIds.test.ts requires every id in KNOWN_QUESTION_IDS to be either in
// the bank or a key of this map, and every target to be in the bank. If a
// question is retired with no true replacement, alias it to the nearest
// question on the same card and say so in the comment.
//
// Each mapping below was checked from the question text before and after
// be5f07e (2026-10-09), which turned "which shape does X show?" round into
// "this shape is showing - what is she?". Same fact, asked the other way.

export const ID_ALIASES: Readonly<Record<string, string>> = {
  // "What day shape does a vessel not under command display?" -> two balls.
  // vt-01: "This vessel is showing two black balls in a vertical line."
  'ds-02': 'vt-01',
  // RAM -> ball-diamond-ball. vt-02: "a ball, a diamond and a ball".
  'ds-05': 'vt-02',
  // Constrained by her draft -> one black cylinder. vt-03: "a single black cylinder".
  'ds-06': 'vt-03',
  // Fishing -> two cones apexes together. vt-04: "two cones with their apexes together".
  'ds-09': 'vt-04',
  // Vessel being towed, tow over 200 m -> one diamond. ds-04: "A single black
  // diamond is the only shape" -> part of a tow (either end). Not vt-06, which
  // draws the towing vessel with her tow astern.
  'ds-11': 'ds-04',
  // "Where is the anchor ball displayed?" -> in the fore part. ds-01: "one
  // black ball in her fore part" -> at anchor.
  'ds-14': 'ds-01',
  // Sailing vessel under sail alone -> no shape. vt-05: "under sail and
  // carries no day shape at all".
  'ds-15': 'vt-05',
};

// Follows an alias chain to a live id (a -> b -> c if b was later retired
// too). Stops on a cycle rather than looping; knownIds.test.ts forbids cycles.
export function resolveQuestionId(id: string): string {
  let cur = id;
  const seen = new Set<string>();
  while (Object.prototype.hasOwnProperty.call(ID_ALIASES, cur) && !seen.has(cur)) {
    seen.add(cur);
    cur = ID_ALIASES[cur];
  }
  return cur;
}
