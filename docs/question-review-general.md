# Question review: the other ten topics

2026-12-24. The 206 questions in distress signals, VHF procedure, signal flags, anchor types, deck seamanship, life jackets, fire safety, chart symbols, tides and weather, each checked against a published source: the answer, every wrong option, the explanation and the source label. No question was added or removed, and every id, level and home card is unchanged. The first 114 are in `question-review-rules.md`.

## For you to check

1. **pf-30, Level 100.** This was wrong, and the answer has changed from Type II to **Type I**. The Coast Guard's 2024 rule says Level 100 approval replaces Type I approval. Its own boating page describes Level 100 for waiting in *sheltered* water, which reads more like Type II, so an event paper could still say II. pf-14 (Level 150) also answers Type I.
2. **ti-15, when the current turns.** The Sea Scout Manual (chapter 9) says there is no current at the exact time of high or low water. NOAA and Bowditch say the two often do not match, and Fathom follows them. A paper marked from the Manual may want the other answer.
3. **pf-05, the inflatable.** Inflatables were approved as Types I, II, III and V, so the picture alone cannot settle it. The question now says the label counts it only while it is worn, which points to Type V. Some Type III inflatables also say it, so a Type III is not impossible, only less likely.
4. **an-08, an-09, an-11, anchors.** The guides disagree. Resetting: the Manual and West Marine credit the plow, *Yachting Monthly* does not. Grass: BoatUS calls it the plow's weak point, West Marine still prefers a plow there. Rock: West Marine and BoatTest accept the claw, BoatUS does not, so an-11 no longer mentions rock.
5. **dk-26 and dk-24, helm orders.** "Meet her" now slows the swing, as the Manual says, rather than stopping it. The Manual prints dk-24's order as "steady as you go".
6. **cs-16, magenta.** Chart No. 1 says magenta marks what matters. That it can be read under a red light is widely repeated, but no official source was found, so it moved from the answer to the explanation as "the usual reason given".
7. **wx-13, wx-16, the 24 hours.** The Weather Service says these clouds run ahead of a front. It gives no number of hours, and other guides say anything from 6 to 36.
8. **wx-07, older wind names.** Force 7 was once "moderate gale", which was a wrong option here and is gone. Older tables also call force 11 "storm", which is still an option in wx-11.

## Left unchecked, or checked only in part

- **ti-20** (wind against tide): no official page was found. It is ordinary seamanship.
- **wx-16** (mackerel sky): only almanacs and general reference pages.
- **sf-01 to sf-20:** compared again on 2026-12-24 with Pub. 102 as revised in 2020. All twenty agree with it.
- **vf-01 to vf-17:** the FCC and Coast Guard radio pages refused every request. The FCC's own rules (47 CFR Part 80), the Sea Scout Manual and BoatUS were used instead.
- **pf-21:** the Coast Guard says 80 pounds is "generally" the limit and sends you to the label. The age of 16 is firm.
- **dk-11** (thwart): the Sea Scout Manual uses the word but does not define it.
- **an-10** (CQR and Delta): the hinge was checked only in Wikipedia.

## Answers that changed in meaning

Players have history on these. Everything else kept its answer, though many are worded more briefly.

| Id | Before | Now | Why |
|---|---|---|---|
| pf-30 | Type II | Type I | Level 100 replaced Type I in the 2024 rule. |
| pf-10 | Only when it is worn, as its label specifies | Only when it is used as its label says, worn if the label says so | 33 CFR 175.15 asks for use as labelled. Not every Type V must be worn. |
| pf-13 | Performance levels: 50, 70, 100 and 150 | Performance levels, such as 50, 70 and 100 | New approvals are to those three. |
| pf-21 | Under 16, or under 80 pounds (any inflatable) | The same limits, for the older Type-marked ones only | The new standard allows some inflatables for younger wearers. |
| dk-26 | Check the swing, without turning back | Slow the swing, without turning back | The Manual's definition. |
| cs-16 | Reserved for what must not be missed, and readable under a red light | Used to make important features stand out | Chart No. 1 gives the reason on the right, and not the one on the left. |

## Length

| | 206 before | 206 after | All 320 before | All 320 after |
|---|---|---|---|---|
| Right answer is the single longest option | 103 of 206 (50.0%) | 44 of 206 (21.4%) | 133 of 320 (41.6%) | 74 of 320 (23.1%) |
| Right answer is the single shortest option | 25 of 206 (12.1%) | 32 of 206 (15.5%) | 39 of 320 (12.2%) | 46 of 320 (14.4%) |
| Right answer over 1.25 times the longest wrong one | 72 | 0 | 72 | 0 |
| Score from always picking the longest | 52.8% | 24.9% | 44.6% | 26.6% |

"All 320 before" is the start of this session, after the first 114 were done. Before either session the longest share was 149 of 320 (46.6%).

`src/__tests__/answerLength.test.ts` holds the whole bank and each category to it: never over 1.25 times, longest in at most 35%, shortest in at most 25%.

## The word "distress"

In 13 of the 24 distress questions the word sat in one option only, and in 11 of those that option was the answer. Now it is in none or in at least two, and `src/__tests__/distressWord.test.ts` holds that.

## Sources

All read as text on 2026-12-24.

- **Distress signals:** Annex IV as printed in Coast Pilot 4 (NOAA, 20 Dec 2026), 33 CFR Part 87 and 33 CFR 175 Subpart C.
- **VHF:** 47 CFR Part 80 (eCFR).
- **Signal flags:** International Code of Signals, Pub. 102, 1969 edition, revised 2020 (first checked
  against the 2003 revision).
- **Life jackets:** 33 CFR Part 175 (eCFR, 1 Dec 2026), 46 CFR Part 160, the final rule of 6 December 2024 (89 FR, document 2024-28264), the Coast Guard's boating page and life jacket brochure, and America's Boating Club's guide to the new labels.
- **Fire:** 33 CFR 175 Subpart E and the Coast Guard's fire extinguisher page.
- **Charts:** U.S. Chart No. 1 (NOAA and NGA). References are its section letter and number.
- **Tides:** NOAA National Ocean Service (NOS) tutorial and glossary, and Bowditch, *The American Practical Navigator*.
- **Weather:** National Weather Service (NWS) Beaufort, glossary and cloud pages, and the National Severe Storms Laboratory (NSSL).
- **Deck seamanship and anchors, where there is no regulation:** the Sea Scout Manual (**SSM**, 2025 printing), the Coast Guard's *Boat Crew Seamanship Manual* (**BCSM**) and *Boat Crew Handbook, Seamanship Fundamentals* (**BCH**), and the BoatUS, West Marine and BoatTest anchor guides.

## Every question

"Right" means the answer, the three wrong options and the explanation agreed with the source. "Changed" is what this session did, for accuracy, length or spelling: wording 102, option 76, nothing 75, explanation 35, answer 6.

## Distress signals (24)

| Id | Source | What was found | Changed |
|---|---|---|---|
| di-01 | Annex IV 1(i) | Right. A white flare was offered against a red light, which nobody would pick. | wording, option |
| di-02 | Annex IV 1(i) | The word "distress" marked the right answer. | wording, option |
| di-03 | Annex IV 1(j); 33 CFR 175.130 | The word "distress" marked the right answer. | wording, option |
| di-04 | Annex IV 1(c) | The word "distress" marked the right answer. It also repeated the question's words, and a green star was offered against red ones. | wording, option |
| di-05 | Annex IV 1(f) | The word "distress" marked the right answer. | wording, option |
| di-06 | Annex IV 1(g) | The word "distress" marked the right answer. | wording, option |
| di-07 | Annex IV 1(k) | The word "distress" marked the right answer. It repeated the question almost word for word. | wording, option |
| di-08 | Annex IV 1(h) | The word "distress" marked the right answer. | wording, option |
| di-09 | Annex IV 1(a) | Right. | nothing |
| di-10 | Annex IV 1(b) | The word "distress" marked the right answer. | wording, option |
| di-11 | Annex IV 1(d) | Right. "The letter O repeated" was an option nobody would pick. | wording, option |
| di-12 | Annex IV 1(e); 47 CFR 80.314 | Right. | nothing |
| di-13 | Annex IV 1(n) | Right. | wording, option |
| di-14 | Annex IV 2 | The word "distress" marked the right answer. | wording, option |
| di-15 | Rule 37 | The word "distress" marked the right answer. | wording, option |
| di-16 | Annex IV 1(c), (i), (j) | Answer right. The explanation passed over the red stars. | wording, option, explanation |
| di-17 | Annex IV 1(l) | Right. | nothing |
| di-18 | Annex IV 1(m) | Right. The length gave it away. | wording, option |
| di-19 | Annex IV 1(o) | The word "distress" marked the right answer. | wording, option |
| di-20 | Annex IV 3(b) | Right. Only the first two options answered the second half of the question. | wording, option |
| di-21 | Annex IV 3(a) | Right. "Water but no food" and the rest stand. | wording, option |
| di-22 | 33 CFR 87.01(p); 46 CFR 161.013 | Answer right, inland only. Nothing was said about the electric SOS lights now sold in place of flares. | wording, option, explanation |
| di-23 | Rule 36 | The word "distress" marked the right answer. | wording, option |
| di-24 | Rule 36 (International) | The word "distress" marked a wrong option. | wording, option |

## VHF procedure (17)

| Id | Source | What was found | Changed |
|---|---|---|---|
| vf-01 | 47 CFR 80.314 | Right. | nothing |
| vf-02 | 47 CFR 80.327 | Right. | nothing |
| vf-03 | 47 CFR 80.329 | Right. | nothing |
| vf-04 | 47 CFR 80.313; SSM 3.4.1 | Answer right. "Those calls" meant the question before it, which a quiz does not show. | wording |
| vf-05 | 47 CFR 80.314(c) | Right. | nothing |
| vf-06 | 47 CFR 80.314(c) | Right. The length gave it away. | wording, option |
| vf-07 | 47 CFR 80.314(c) | Right. | nothing |
| vf-08 | 47 CFR 80.314(c) | Right. The name of your insurer was an option nobody would pick. | wording, option |
| vf-09 | 47 CFR 80.314(b); SSM 3.4.1.1 | Right. A routine call to the marina was an option nobody would pick. | option |
| vf-10 | 47 CFR 80.327; SSM 3.4.1.1 | Right. Waiting until you are closer to the rocks was an option nobody would pick. | option |
| vf-11 | 47 CFR 80.329 | Right. | nothing |
| vf-12 | 47 CFR 80.329 | Right. | nothing |
| vf-13 | 47 CFR 80.321 to 80.326; SSM 3.4.1.1 | Right. | wording |
| vf-14 | 47 CFR 80.324 | Right. | nothing |
| vf-15 | 47 CFR 80.373(f); BoatUS | Two right answers: trying the marina on its own channel first is good practice. | wording, option, explanation |
| vf-16 | SSM 3.4.1.1 | Right. | wording, option |
| vf-17 | 47 CFR 80.320(b); Annex IV 1(l) | Right. | option |

## Signal flags (20)

| Id | Source | What was found | Changed |
|---|---|---|---|
| sf-01 | Pub. 102, single-letter signals: A | Answer right. The explanation said the sport diver flag carries less weight; many states require it. | option, explanation |
| sf-02 | Pub. 102, single-letter signals: B | Right. The length gave it away. | option, explanation |
| sf-03 | Pub. 102, single-letter signals: C | Right. | nothing |
| sf-04 | Pub. 102, single-letter signals: D | Right. The length gave it away. | option |
| sf-05 | Pub. 102, single-letter signals: E | Right. | nothing |
| sf-06 | Pub. 102, single-letter signals: F | Right. | option |
| sf-07 | Pub. 102, single-letter signals: G | Right. | nothing |
| sf-08 | Pub. 102, single-letter signals: H | Right. | nothing |
| sf-09 | Pub. 102, single-letter signals: I | Right. | nothing |
| sf-10 | Pub. 102, single-letter signals: N | Right. | nothing |
| sf-11 | Pub. 102, single-letter signals: O | Right. | nothing |
| sf-12 | Pub. 102, single-letter signals: P | Answer right. It asked what she tells her crew, and three options were not for her crew. | wording, option |
| sf-13 | Pub. 102, single-letter signals: Q | Right. The option people really confuse it with, sickness on board, was missing. | option, explanation |
| sf-14 | Pub. 102, single-letter signals: S | Right. | nothing |
| sf-15 | Pub. 102, single-letter signals: V | Right. | nothing |
| sf-16 | Pub. 102, ch. 1 | Right. The length gave it away. | wording, option |
| sf-17 | Pub. 102, ch. 1 | Right. The length gave it away. | wording |
| sf-18 | Pub. 102, single-letter signals: A | Right. | nothing |
| sf-19 | Pub. 102, single-letter signals: O | Right. | nothing |
| sf-20 | Pub. 102, single-letter signals: P | Right. | nothing |

## Anchor types (13)

| Id | Source | What was found | Changed |
|---|---|---|---|
| an-01 | SSM 4.3.2; BCH H.5 | Right. | nothing |
| an-02 | SSM 4.3.2 | Right. | option |
| an-03 | BoatUS; West Marine | Right. | nothing |
| an-04 | SSM 4.3.2; BoatUS | Right. | wording |
| an-05 | SSM 4.3.2.4 | Right. | option |
| an-06 | SSM 4.3.2; BoatUS; West Marine | Right. | option |
| an-07 | West Marine; BoatUS | Right. | nothing |
| an-08 | SSM 4.3.2; West Marine; BoatUS | Answer supported. See the list above. | option, explanation |
| an-09 | BoatUS; BoatTest | Answer supported. See the list above. | explanation |
| an-10 | SSM 4.3.2; Wikipedia, *Anchor* | Right. | nothing |
| an-11 | West Marine; BoatUS; BoatTest | Two right answers: a plow is as good a choice on rock, and guides disagree about the claw there. | wording, option, explanation |
| an-12 | SSM 4.3.2; BoatUS; West Marine | Answer right. The explanation leaned on the claw working on rock. | wording, explanation |
| an-13 | SSM 4.3.2.4; BoatUS | Right. The length gave it away. | wording |

## Deck seamanship (27)

| Id | Source | What was found | Changed |
|---|---|---|---|
| dk-01 | SSM glossary | Right. | nothing |
| dk-02 | SSM glossary | Right. | nothing |
| dk-03 | SSM glossary | Right. | nothing |
| dk-04 | SSM 6.1 | Right. | nothing |
| dk-05 | SSM glossary | Right. | nothing |
| dk-06 | SSM 6.1 | Right. The other options were all half its length. | option, explanation |
| dk-07 | SSM 6.1 | Right. | nothing |
| dk-08 | SSM glossary, 4.6.3 | Answer right. "Steering does nothing until she is moving" left out the wash from the propeller. | explanation |
| dk-09 | BCSM ch. 8 | Right. | nothing |
| dk-10 | SSM glossary | Right. | nothing |
| dk-11 | SSM, canoeing | Right. The Manual uses the word but does not define it. | nothing |
| dk-12 | SSM glossary | Right. "Aloft" was half its length and hard to pick. | option |
| dk-13 | SSM glossary | Right. | nothing |
| dk-14 | SSM 4.1.2, glossary | Right. | nothing |
| dk-15 | SSM 4.1.2, glossary | Right. The length gave it away. | wording |
| dk-16 | SSM glossary; BCH C.4 | Answer right. A whipped end is often the bitter end, so that option was half true. | wording, option, explanation |
| dk-17 | SSM 4.1.2; BCH C.4 | Two right answers: both books count the part made fast to a cleat as the standing part. | wording, option, explanation |
| dk-18 | SSM glossary; BCH C.4 | Right. The length gave it away. | wording |
| dk-19 | SSM 4.1.1 | Right. The length gave it away. | wording, explanation |
| dk-20 | SSM 4.1.1.1, glossary | Right. | nothing |
| dk-21 | SSM 4.1.1 | Right. The length gave it away. | wording, option |
| dk-22 | BCSM ch. 7 | Right. | wording |
| dk-23 | SSM 4.6.3 | Right. The length gave it away. | wording, option |
| dk-24 | SSM 4.6.3 | Right. The Manual prints the order as "steady as you go". | wording, explanation |
| dk-25 | SSM 4.6.3 | Right. | wording |
| dk-26 | SSM 4.6.3 | The explanation said the order stops the swing. The Manual says slow it "without completely stopping it". | **answer**, explanation |
| dk-27 | SSM 4.6.3 | Right. | wording, option |

## Life jackets (30)

| Id | Source | What was found | Changed |
|---|---|---|---|
| pf-01 | 46 CFR 160.055; 89 FR (6 Dec 2024) | Answer right. Did not say new designs are no longer approved as Type I. | explanation |
| pf-02 | USCG boating page; 46 CFR 160.064 | Right. | nothing |
| pf-03 | 46 CFR 160.050; 175.15(b) | Right. | nothing |
| pf-04 | 46 CFR 160.048 | Right. | nothing |
| pf-05 | 46 CFR 160.076-9; USCG boating page | Two right answers: inflatables were also approved as Type III. The question now gives what its label says. | wording, explanation |
| pf-06 | USCG boating page | Answer right. A throwable was offered as a wearable. Type II, the real confusion, was missing. | option, explanation |
| pf-07 | USCG boating page | Answer right for foam. An inflatable Type I needs 34 pounds. | wording, explanation |
| pf-08 | USCG boating page | Answer right for foam only. | wording |
| pf-09 | 33 CFR 175.15 | Right. The length gave it away. | wording, option |
| pf-10 | 33 CFR 175.15(a)(2) | Too narrow. The rule is use as the label says. That often means worn, but not always. | **answer**, option, explanation |
| pf-11 | USCG boating page | Answer right. The explanation did not place Level 100. | wording, explanation |
| pf-12 | USCG boating page | Right. | nothing |
| pf-13 | 89 FR (6 Dec 2024); USCG boating page | Named four levels as the scheme. New approvals since 2025 are to 50, 70 and 100. | **answer**, option, explanation |
| pf-14 | USCG boating page | Answer right. The explanation did not say Level 100 took over from Type I. | explanation |
| pf-15 | 89 FR (6 Dec 2024); 175.21 | Right. The length gave it away. | wording, option, explanation |
| pf-16 | America's Boating Club label guide | Right. The length gave it away. | wording, option |
| pf-17 | 33 CFR 175.15(c), .25 | Right. The length gave it away. | wording, option |
| pf-18 | USCG boating page | Answer right on both labels. Only the older sizes were given. | explanation |
| pf-19 | 33 CFR 175.21(b) | Right. The length gave it away. | wording, option |
| pf-20 | USCG boating page | Right. | wording |
| pf-21 | USCG boating page; 89 FR (6 Dec 2024) | Out of date as a flat rule. It holds for the older, Type-marked inflatables; the new standard allows some for younger wearers. | **answer**, wording, option, explanation |
| pf-22 | USCG brochure | Right. The length gave it away. | wording |
| pf-23 | 33 CFR 175.23 | Right. The length gave it away. | wording, option |
| pf-24 | 33 CFR 175.23 | Right. The length gave it away. | wording |
| pf-25 | 33 CFR 175.23 | Right. An option mentioned a distress signal, which no tube makes. | wording, option |
| pf-26 | 33 CFR 175.21, .23 | Right. The length gave it away. | wording |
| pf-27 | 33 CFR 175.19 | Right. The length gave it away. | wording |
| pf-28 | 33 CFR 175.17(a) | Right. The length gave it away. | wording |
| pf-29 | 33 CFR 175.17(b), (c) | Right. | nothing |
| pf-30 | 89 FR (6 Dec 2024) | **Wrong.** Level 100 took the place of Type I, not Type II. | **answer**, wording, option, explanation |

## Fire safety (12)

| Id | Source | What was found | Changed |
|---|---|---|---|
| fs-01 | SSM 3.2.4.4 | Right. The length gave it away. | wording, option |
| fs-02 | SSM 3.2.4.4 | Right. | wording, option |
| fs-03 | SSM 3.2.4.4 | Right. The length gave it away. | wording, option |
| fs-04 | SSM 3.2.4.4 | Right. The length gave it away. | wording, option |
| fs-05 | SSM 3.2.4.4 | Answer right. A clause of the explanation made no sense. | explanation |
| fs-06 | SSM 3.2.4.5 | Right. "It is permitted" did not answer the question. | wording, option |
| fs-07 | SSM 3.2.4 | Right. | nothing |
| fs-08 | SSM 3.2.4.5; USCG fire extinguisher page | Right. The length gave it away. | wording, option |
| fs-09 | SSM 3.2.4.5 | Right. | nothing |
| fs-10 | SSM 3.3.1 | Right. The length gave it away. | wording |
| fs-11 | SSM 3.3.1 | Right. The length gave it away. | wording |
| fs-12 | 33 CFR 175.320, .380; USCG fire extinguisher page | Answer right. It used the old B-I marking and said nothing of the 2018 model year or the twelve-year limit. | wording, option, explanation |

## Chart symbols (17)

| Id | Source | What was found | Changed |
|---|---|---|---|
| cs-01 | Chart No. 1, P 10, P 16 | Right. | nothing |
| cs-02 | Chart No. 1, P 10.6 | Right. The length gave it away. | wording |
| cs-03 | Chart No. 1, P 10.3 | Right. | nothing |
| cs-04 | Chart No. 1, P 10.2, P 50 | Answer right. The abbreviation today is "Oc". | wording, explanation |
| cs-05 | Chart No. 1, P 10.1 | Right. | wording |
| cs-06 | Chart No. 1, P 10.9, Q 130 | Right. | wording, option |
| cs-07 | Chart No. 1, P 10.4 | Right. The length gave it away. | wording |
| cs-08 | Chart No. 1, J 3 | Right. | nothing |
| cs-09 | Chart No. 1, J 10 | Right. The length gave it away. | wording |
| cs-10 | Chart No. 1, I 15 and p. 6 | Right. The length gave it away. | wording, option |
| cs-11 | Chart No. 1, p. 6 | Right. | wording |
| cs-12 | Chart No. 1, B 7 | Right. The length gave it away. | wording |
| cs-13 | Chart No. 1, K | Right. | nothing |
| cs-14 | Chart No. 1, Q 80 | Right. The length gave it away. | wording |
| cs-15 | Chart No. 1, S 3 | Right. The length gave it away. | wording |
| cs-16 | Chart No. 1, p. 8 | Chart No. 1 says magenta is for emphasis. It does not say why that colour. See the list above. | **answer**, explanation |
| cs-17 | Chart No. 1, introduction | Right. | wording, option |

## Tides (21)

| Id | Source | What was found | Changed |
|---|---|---|---|
| ti-01 | NOS glossary | Right. | nothing |
| ti-02 | NOS glossary | Answer right. The explanation pointed to "the next question", which is never next. | explanation |
| ti-03 | NOS glossary | Right. The length gave it away. | wording |
| ti-04 | NOS tides tutorial | Right. | nothing |
| ti-05 | NOS tides tutorial | Right. | nothing |
| ti-06 | NOS tides tutorial | Right. | nothing |
| ti-07 | NOS tides tutorial | Right. | nothing |
| ti-08 | NOS tides tutorial | Right. | nothing |
| ti-09 | NOS tides tutorial | Right. "No moon in the sky at all" was an option nobody would pick. | wording, option |
| ti-10 | NOS, *What is a king tide?* | Right. | wording |
| ti-11 | NOS glossary | Right. The length gave it away. | wording, option |
| ti-12 | NOS tides tutorial | Right. The length gave it away. | wording, option |
| ti-13 | NOS tides tutorial | Right. | nothing |
| ti-14 | Bowditch ch. 9 | Right. The length gave it away. | wording |
| ti-15 | NOS glossary; Bowditch ch. 9 | Right. The Sea Scout Manual says otherwise. See the list above. | nothing |
| ti-16 | NOS glossary | Right. | nothing |
| ti-17 | NOS glossary | Right. | nothing |
| ti-18 | NOS glossary | Right. Two options gave themselves away: "when the current is at its strongest". | option |
| ti-19 | Arithmetic | Right. | nothing |
| ti-20 | No page found | Common seamanship. See the list above. | wording |
| ti-21 | Bowditch ch. 9; NOS glossary | Right. | nothing |

## Weather (25)

| Id | Source | What was found | Changed |
|---|---|---|---|
| wx-01 | NWS Beaufort page | Right. The length gave it away. | wording |
| wx-02 | NWS Beaufort page; SSM 10.1.5.1 | Right. | nothing |
| wx-03 | NWS Beaufort page | Right. | nothing |
| wx-04 | NWS Beaufort page | Right. | nothing |
| wx-05 | NWS Beaufort page | Right. | nothing |
| wx-06 | NWS Beaufort page | Right. | nothing |
| wx-07 | NWS Beaufort page | Two right answers: "moderate gale" is an older name for the same force. | option, explanation |
| wx-08 | NWS Beaufort page | Right. | nothing |
| wx-09 | NWS Beaufort page | Right. | nothing |
| wx-10 | NWS Beaufort page | Right. | nothing |
| wx-11 | NWS Beaufort page | Right. | nothing |
| wx-12 | Two NWS Beaufort pages | Right. The length gave it away. | wording |
| wx-13 | NWS Louisville clouds page | Right. The length gave it away. | wording |
| wx-14 | NWS Louisville clouds page | Right. | nothing |
| wx-15 | NWS Louisville clouds page; SSM 10.1.6 | Right. The length gave it away. | wording |
| wx-16 | No official page found | Weather lore. See the list above. | nothing |
| wx-17 | NWS Louisville clouds page; BCSM table 12-3 | Right. | wording |
| wx-18 | NWS Louisville clouds page | Right. | nothing |
| wx-19 | NWS Louisville clouds page; SSM 10.1.6 | Right. | nothing |
| wx-20 | NSSL thunderstorm page; NWS glossary | Right. The length gave it away. | wording |
| wx-21 | BCSM table 12-3 | Right. The length gave it away. | wording |
| wx-22 | BCSM table 12-3 | Right. The length gave it away. | wording |
| wx-23 | SSM 10.1.2; NWS glossary | Right. | wording |
| wx-24 | SSM glossary; NWS glossary | Right. "Backing under another name" was an option nobody would pick. | wording, option |
| wx-25 | NWS glossary | "Hauled aft" could be argued: sailors say a wind hauls. | option |
