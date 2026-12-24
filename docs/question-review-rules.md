# Question review: rules and buoyage

2026-12-24. The 114 questions in vessel hierarchy, navigation lights, vessel types, day shapes, sound signals and buoyage, each checked against the published text: the answer, every wrong option, the explanation and the citation. No question was added or removed, and every id, level and home card is unchanged. The other 206 are in `question-review-general.md`.

## For you to check

1. **vt-04.** You and the November audit had the cones in Rule 26(b)(ii). The text has them in **26(b)(i)** for a trawler and **26(c)(i)** for other fishing, in the International and the Inland Rules, in three separate printings. 26(b)(ii) is a masthead light. The question now cites 26(c)(i) first and 26(b)(i) after it.
2. **nl-32.** Two anchor lights must be shown at 50 metres or more and may be shown below that, so "50 metres or more" is the best answer but not certain. The option that clashed is gone and the explanation says so.
3. **vh-01, vh-10 and the event papers.** If a marking key puts not under command above restricted in her ability to manoeuvre, it does not follow Rule 18. Fathom now follows the Rule.
4. **vh-02.** The old answer included a vessel constrained by her draft. A key may still teach that. Rule 18(d) asks a sailing vessel to avoid impeding her, which is a different duty, and only in the International Rules.
5. **by-25.** No text says which way the marks open when you are off a range. It was checked by working out the geometry.
6. **by-28, by-29, by-30.** The examples (ROCK, a swimming beach, a wake limit) are common usage. § 62.33 gives only the four shapes and their meanings.
7. **by-17.** The countries come from the history section of R1001. Its map of the regions is a picture and was not read.

## Answers that changed in meaning

Players have history on these. Everything else kept its answer, though some are worded more briefly.

| Id | Before | Now | Why |
|---|---|---|---|
| vh-02 | Both a RAM vessel and a vessel constrained by her draft | A vessel restricted in her ability to manoeuvre | Rule 18(b) does not name the second. |
| vh-08 | The give-way vessel has not taken sufficient action and collision appears imminent | Once the give-way vessel is clearly not taking appropriate action | Rule 17(a)(ii) does not wait for collision to be imminent. |
| nl-21 | A power-driven vessel underway and making way | A power-driven vessel underway | The lights are the same when she is stopped. |
| by-24 | You are on the range line - the centreline of the channel they mark | You are on the range line, which leads along the channel | The chart says whether it is the centreline. |

## Length

| | Before | After |
|---|---|---|
| Right answer is the single longest option | 46 of 114 (40.4%) | 30 of 114 (26.3%) |
| Right answer is the single shortest option | 14 of 114 (12.3%) | 14 of 114 (12.3%) |
| Right answer over 1.25 times the longest wrong one | 27 | 0 |
| Score from always picking the longest | 42.5% | 29.8% |

`src/__tests__/answerLength.test.ts` holds this, now for all 320 questions.

## Sources

All read as text on 2026-12-24. The citation in the first column of each table is to these.

- **International Rules:** US Coast Pilot 4, Navigation Rules (NOAA, 20 Dec 2026), and the older Coast Guard book *Navigation Rules, International-Inland*, which prints both sets side by side.
- **Inland Rules:** 33 CFR Part 83, and Part 84 for Annex I (eCFR, 17 Dec 2026). A rule below is in both sets unless it says otherwise.
- **US buoyage (§):** 33 CFR Part 62 (eCFR, 17 Dec 2026).
- **IALA (R1001):** IALA Recommendation R1001, *The IALA Maritime Buoyage System*, edition 2.0.
- **Not reached:** the Coast Guard's own handbook page. The texts above cover the same rules, so no question was left unchecked.
- The two International printings differ once: Coast Pilot 4 leaves "anchorage" out of Rule 30(e). The Coast Guard book and the Inland Rules have it, and ds-12 follows them.

## Every question

"Right" means the answer, the three wrong options and the explanation agreed with the source. "Changed" is what this session did, for accuracy, length or spelling: explanation 61, option 49, wording 40, nothing 32, citation 20, answer 4.

## Vessel hierarchy (20)

| Id | Source | What was found | Changed |
|---|---|---|---|
| vh-01 | Rule 18(a), (b), (c); 3(h) | Said a vessel not under command ranks above everyone. Rule 18 lists one restricted in her ability to manoeuvre beside her. The question now asks only what the text settles. | wording, explanation |
| vh-02 | Rule 18(b), 18(d)(i) | Keyed answer was wrong: 18(b) does not name a vessel constrained by her draft, and 18(d)(i) only says avoid impeding her. | **answer**, wording, option, explanation, citation |
| vh-03 | Rule 15(a) | Answer right. The other vessel was never said to be power-driven, and Rule 15 needs both to be. | wording, option, explanation, citation |
| vh-04 | Rule 14(a) | Answer right. "The slower vessel gives way" was an option nobody would pick. | option, explanation, citation |
| vh-05 | Rule 13(b) | Right. | explanation, citation |
| vh-06 | Rule 13(a) | Right. | explanation, citation |
| vh-07 | Rule 17(a)(i) | Right. | explanation, citation |
| vh-08 | Rule 17(a)(ii), 17(b), 17(c) | Keyed answer used the wrong test ("collision appears imminent"). 17(a)(ii) is as soon as it becomes apparent that the other is not taking appropriate action. The 17(b) test is now a wrong option. | **answer**, wording, option, explanation |
| vh-09 | Rule 18(a)(iii), 18(b)(iii), 18(c); 13(a); 3(h) | Two right answers: a vessel constrained by her draft is power-driven, so she keeps out of the way of a fishing vessel as well. | wording, option, explanation, citation |
| vh-10 | Rule 18(a) to (f) | Answer right. The explanation ranked NUC over RAM over CBD and left out WIG craft. | explanation |
| vh-11 | Rule 12(a)(i) | Right. | nothing |
| vh-12 | Rule 12(a)(ii) | Answer right. "The overtaking vessel only" was half true, because Rule 13 comes first. | option |
| vh-13 | Rule 13(a), 13(d), 17(a)(i) | Right. | wording, explanation, citation |
| vh-14 | Rule 9(b), 9(d) | Right. | wording, option, explanation |
| vh-15 | Rule 9(c) | Right. | nothing |
| vh-16 | Rule 10(j) | Answer right. "Any vessel engaged in fishing" could be argued for a sailing vessel, from 18(b)(iii). | option |
| vh-17 | Rule 18(a) | Right. | wording, option, explanation |
| vh-18 | Rule 11, 19(a) to (e) | Answer right. The explanation sent every case to 19(d), which is for a vessel detected by radar alone. | wording, explanation |
| vh-19 | Rule 18(e), 18(f) | Answer right. The rule says "in general", and WIG craft have the same duty, so she is not alone at the bottom. | wording, explanation |
| vh-20 | Rule 7(a), 7(d)(i), 7(d)(ii) | Right. | wording, option, explanation |

## Navigation lights (33)

| Id | Source | What was found | Changed |
|---|---|---|---|
| nl-01 | Rule 21(b) | Right. | wording, explanation, citation |
| nl-02 | Rule 21(b) | Right. | wording, explanation, citation |
| nl-03 | Rule 21(a) | Right. | explanation, citation |
| nl-04 | Rule 23(a), 23(d)(i) | Two right answers: a vessel under 12 metres may show an all-round white light and sidelights. | wording, option, explanation, citation |
| nl-05 | Rule 30(a), 30(b) | Two right answers: 30(b) is a "may", so a vessel under 50 metres may also show two. | option, explanation, citation |
| nl-06 | Rule 21(c) | Right. | explanation, citation |
| nl-07 | Rule 27(a)(i), (iii) | Right. | explanation, citation |
| nl-08 | Rule 24(a)(i) | Right. | explanation, citation |
| nl-09 | Rule 28 (International only) | Answer right. Did not say the Inland Rules have no such vessel. | explanation |
| nl-10 | Rule 29(a)(i) | Right. | explanation, citation |
| nl-11 | Rule 25(a), 25(c) | Right. Two red lights with sidelights was an option nobody would pick. | option, explanation |
| nl-12 | Rule 23(d)(i), 23(d)(ii) | Two right answers: under 7 metres and 7 knots, the white light alone can be enough in the International Rules. | option, explanation |
| nl-13 | Rule 25(b), 21(b) | Right. | wording, option |
| nl-14 | Rule 26(b)(i) | Right. | nothing |
| nl-15 | Rule 26(c)(i) | Right. | nothing |
| nl-16 | Rule 27(b)(i) | Right. | nothing |
| nl-17 | Rule 24(a)(iv), 21(d) | Right. | wording, option |
| nl-18 | Rule 30(a)(i), (ii) | Right. | wording, option |
| nl-19 | Rule 23(b), 23(c) | Right. | nothing |
| nl-20 | Rule 21(b) | Right. | nothing |
| nl-21 | Rule 23(a) | The answer said "and making way", which these lights do not show: 23(a) is the same stopped or moving. | **answer**, explanation |
| nl-22 | Rule 30(b), 23(a), 23(d) | Two right answers: a power-driven vessel under 7 metres may show the same light. | option, explanation |
| nl-23 | Rule 27(a), 30(d) | Right. | wording, option, explanation |
| nl-24 | Rule 29(a) | Right. | option |
| nl-25 | Rule 25(a), 24(e) | Two right answers: a vessel being towed shows the same lights. | option, explanation |
| nl-26 | Rule 23(d)(i) | Answer right. "A vessel at anchor with her deck lights on" was an option nobody would pick. | wording, option, explanation |
| nl-27 | Rule 26(b) | Answer right. The rule says a dredge net, not a dredge. | explanation |
| nl-28 | Rule 26(c) | Right. | wording, option |
| nl-29 | Rule 27(b)(i), (iii) | Answer right. Making way adds a masthead light too, which was left out. | wording, option, explanation |
| nl-30 | Rule 24(a) | Right. | nothing |
| nl-31 | Rule 24(a)(i) | Answer right. The explanation called counting the lights the only way to know how long the tow is. | wording, option, explanation |
| nl-32 | Rule 30(a), 30(b) | An option (at anchor, under 50 metres) could be right too: she may show both lights. | option, explanation |
| nl-33 | Rule 23(b), 23(c); 32 CFR 707.7 (withdrawn 2019) | An option (a submarine) may show a flashing amber light of her own. | option, explanation |

## Vessel types (6)

| Id | Source | What was found | Changed |
|---|---|---|---|
| vt-01 | Rule 27(a)(ii), 3(f), 18 | Answer right. "Every other vessel" was too wide. | explanation |
| vt-02 | Rule 27(b)(ii), 3(g) | Right. | option |
| vt-03 | Rule 28 (International only), 3(h) | Right. | explanation |
| vt-04 | Rule 26(c)(i), 26(b)(i), 26(c)(ii) | Answer right. The extra cone is apex upwards. Cited to 26(b)(i) alone, which is trawlers. | explanation, citation |
| vt-05 | Rule 25(e) | Two right answers inland: a vessel under 12 metres with her engine running need not show the cone. | option, explanation, citation |
| vt-06 | Rule 24(a)(v), 24(e)(iii) | Right. | wording |

## Day shapes (9)

| Id | Source | What was found | Changed |
|---|---|---|---|
| ds-01 | Rule 30(a)(i), 27(a)(ii), 30(d)(ii) | Right. | nothing |
| ds-03 | Rule 25(e) | Answer right. The Inland exception under 12 metres was missing. | wording, option, explanation |
| ds-04 | Rule 24(a)(v), 24(e)(iii), 24(g)(iv) | Right. | wording |
| ds-07 | Rule 30(d), 27(f) | Answer right. The explanation said the three balls are added to the anchor ball; 30(d) adds them to the anchor LIGHTS. | explanation |
| ds-08 | Rule 27(f), 27(b), 3(g) | Two right answers: mineclearance counts as restricted in her ability to manoeuvre. | option, explanation |
| ds-10 | Rule 26(c)(ii) | Right. | wording, option, explanation |
| ds-12 | Rule 30(e), Inland 30(g) | Right. | wording, option, explanation |
| ds-13 | Rule 30(f), 30(d) | Right. | nothing |
| ds-16 | Annex I section 6; 33 CFR 84.06 | Right. | nothing |

## Sound signals (16)

| Id | Source | What was found | Changed |
|---|---|---|---|
| ss-01 | Rule 34(a), both sets | Right. | option |
| ss-02 | Rule 34(a), both sets | Right. | option |
| ss-03 | Rule 34(a), 34(d) | Right. | option |
| ss-04 | Rule 35(a), (b), (c), (g) | Right. | nothing |
| ss-05 | Rule 35(b) | Right. | wording |
| ss-06 | Rule 35(c), (d), (e), (k) | A second answer could be argued: a power-driven vessel towing or constrained by her draft is a power-driven vessel making way. | wording, option, explanation |
| ss-07 | Rule 32(b) | Right. | nothing |
| ss-08 | Rule 35(g) | Right. | explanation, citation |
| ss-09 | Rule 34(d) | Right. | wording, option, explanation |
| ss-10 | Rule 34(e), 35(a) | Right. | wording, option |
| ss-11 | Rule 34(c)(i), both sets | Answer right. "I agree to be overtaken" makes no sense from the vessel astern. | option |
| ss-12 | Rule 34(c)(i), both sets | Answer right. "I agree to be overtaken" makes no sense from the vessel astern. | option |
| ss-13 | Rule 34(c)(ii), 34(d) | Right. | wording, option |
| ss-14 | Rule 35(g) | Right. | nothing |
| ss-15 | Rule 35(h), (g), (d) | Right. | nothing |
| ss-16 | Rule 32(c), 32(b) | Right. | nothing |

## Buoyage (30)

| Id | Source | What was found | Changed |
|---|---|---|---|
| by-01 | § 62.25(b)(1), 62.43(a), 62.45(b); R1001 2.1.4 | Right. | nothing |
| by-02 | § 62.25(b)(2), 62.43(a), 62.45(b); R1001 2.1.4 | Right. | nothing |
| by-03 | § 62.21(e), 62.25(b) | "Red to port when leaving" was an option, and is true. | wording, option, explanation |
| by-04 | R1001 2.2.4.1 | Right. | nothing |
| by-05 | R1001 2.2.4.3 | Right. | nothing |
| by-06 | R1001 2.2.4.2 | Answer right. The memory hook ("an E on its side") was not true of the shape. | explanation |
| by-07 | R1001 2.2.4.4 | Right. | nothing |
| by-08 | R1001 2.2.1 | Answer right. R1001 says safer water, and to check the chart. | explanation |
| by-09 | § 62.29; R1001 2.3 | Right. | nothing |
| by-10 | § 62.29; R1001 2.3.1 | Answer right, but it repeated the words of the question. The explanation said a small, well-defined danger; R1001 says the mark cannot tell you its extent. | wording, option, explanation |
| by-11 | § 62.27; R1001 2.4 | Right. | nothing |
| by-12 | § 62.31; R1001 2.5 | Right. | nothing |
| by-13 | § 62.31; R1001 2.5.1 | Answer right. A traffic separation scheme was in a wrong option, and special marks do mark those. | wording, option |
| by-14 | § 62.49(a)(1), (b) | Right. | nothing |
| by-15 | § 62.49(a)(2), (b) | Right. | nothing |
| by-16 | § 62.49(a)(2) | Right. | nothing |
| by-17 | § 62.25(d), 62.43(e); R1001 1.1, 2.1 | Answer right. "Most of Asia" is more than R1001 says. | wording, option, explanation |
| by-18 | § 62.21(a); R1001 1.2, 2.2.1 | Answer right. "Four of the five mark types" is out of date: R1001 has six. | explanation |
| by-19 | § 62.25(c); R1001 2.1.5.5 | Right. | nothing |
| by-20 | § 62.25(c); R1001 2.1.5.4 | Right. | nothing |
| by-21 | § 62.25(b)(1), 62.43(a), 62.45(f) | Right. | nothing |
| by-22 | § 62.25(b)(2), 62.43(a), 62.45(f) | Right. | nothing |
| by-23 | § 62.23(c)(3) | Right. | wording, option, explanation |
| by-24 | § 62.41; R1001 2.7.2 | Said the line is the centreline. § 62.41 says the chart has to tell you that. | **answer**, explanation |
| by-25 | Geometry; § 62.41 | Right. | nothing |
| by-26 | § 62.51(b)(1), (2) | Answer right. § 62.51 says mileage, not statute miles. | wording, option, explanation |
| by-27 | § 62.51(b)(3) | Answer right. The passing daymark in the explanation is not in § 62.51, so it is out. | wording, explanation |
| by-28 | § 62.33(a)(1) | Right. | option |
| by-29 | § 62.33(a)(2) | Right. | explanation |
| by-30 | § 62.33(a)(3) | Right. | wording |
