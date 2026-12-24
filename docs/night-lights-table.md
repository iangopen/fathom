# Night lights: the table

Printed from `src/drills/lights/table.ts` by `lightsTable.test.ts`, which fails if the two differ. Do not edit it by hand.

Checked against 33 CFR 83 and 84 (Inland Rules and Annex I, eCFR, 2026-12-22) and the International Rules as amended to
Resolution A.1085(28), as NOAA prints them in Coast Pilot 4, 58th edition (chapter 2; compared 2026-12-24).

Fair views are counted every 5 degrees, out of 72. A view is fair when no other vessel here could show it from any side
and all its lights can be counted. The lone white light at anchor is the exception.

Height is on the scale of the drawing: the deck is at 0.3 and her length is 2.1.

| Vessel | Rule | Lights | Fair views |
|---|---|---|---|
| Ordinary power-driven vessel underway, under 50 metres | Rule 23(a) | 4 | 45 |
| Ordinary power-driven vessel underway, probably 50 metres or more | Rule 23(a) | 5 | 44 |
| Air-cushion vessel, not in displacement mode | Rule 23(b) | 5 | 72 |
| Sailing vessel underway | Rule 25(a) | 3 | 45 |
| Sailing vessel underway, with the optional lights aloft | Rule 25(c) | 5 | 72 |
| Fishing by trawling, making way | Rule 26(b) | 5 | 72 |
| Fishing by trawling, not making way | Rule 26(b) | 2 | 72 |
| Fishing other than trawling, making way | Rule 26(c) | 5 | 72 |
| Fishing other than trawling, not making way | Rule 26(c) | 2 | 72 |
| Pilot vessel on duty, underway | Rule 29(a) | 5 | 72 |
| Not under command, making way | Rule 27(a) | 5 | 72 |
| Not under command, not making way | Rule 27(a) | 2 | 72 |
| Restricted in her ability to manoeuvre, making way | Rule 27(b) | 7 | 72 |
| Restricted in her ability to manoeuvre, not making way | Rule 27(b) | 3 | 72 |
| Constrained by her draft | Rule 28 | 8 | 72 |
| Engaged in mineclearance, underway | Rule 27(f) | 7 | 66 |
| Towing, tow 200 metres or less | Rule 24(a) | 6 | 44 |
| Towing, tow over 200 metres | Rule 24(a) | 7 | 45 |
| At anchor, under 50 metres | Rule 30(b) | 1 | 72 |
| At anchor, probably 50 metres or more | Rule 30(a) | 2 | 72 |
| Aground, probably 50 metres or more | Rule 30(d) | 4 | 72 |

## Ordinary power-driven vessel underway, under 50 metres

Fair views: 45. Ledger: `lights:power-under-50`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Masthead light | 225 | 23(a)(i) | forward of amidships, centreline | 0.95 |
| Green sidelight | 112.5 | 23(a)(iii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 23(a)(iii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 23(a)(iv) | at the stern, centreline | 0.36 |

Rule 23(a): A masthead light with sidelights and a sternlight is a power-driven vessel underway. She shows the same whether she is moving or stopped. A vessel of 50 metres or more must show a second masthead light, further aft and higher, so one alone means she is shorter than that.

## Ordinary power-driven vessel underway, probably 50 metres or more

Fair views: 44. Ledger: `lights:power-50-or-more`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Masthead light | 225 | 23(a)(ii) | aft, centreline | 1.20 |
| Masthead light | 225 | 23(a)(i) | forward, centreline | 0.80 |
| Green sidelight | 112.5 | 23(a)(iii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 23(a)(iii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 23(a)(iv) | at the stern, centreline | 0.36 |

Rule 23(a): Two masthead lights on separate masts, the after one higher, is a power-driven vessel that is probably 50 metres or more. At that length she must show both. A shorter vessel may, so the second light does not prove it. From right ahead the two line up and look like a vessel towing.

## Air-cushion vessel, not in displacement mode

Fair views: 72. Ledger: `lights:air-cushion`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Masthead light | 225 | 23(a)(i) | forward of amidships, centreline | 1.20 |
| Flashing yellow all-round light | 360 | 23(b) | amidships, centreline | 0.95 |
| Green sidelight | 112.5 | 23(a)(iii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 23(a)(iii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 23(a)(iv) | at the stern, centreline | 0.36 |

Rule 23(b): An air-cushion vessel riding on her cushion adds an all-round flashing yellow light to the lights of a power-driven vessel. Wind can push her sideways over the water, so she may not be going the way her sidelights suggest. A towing light is yellow too, but it is steady and shows only from astern.

## Sailing vessel underway

Fair views: 45. Ledger: `lights:sailing`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Green sidelight | 112.5 | 25(a)(i) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 25(a)(i) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 25(a)(ii) | at the stern, centreline | 0.36 |

Rule 25(a): Sidelights and a sternlight with no masthead light is a sailing vessel underway. Once she uses her engine she is a power-driven vessel and must show a masthead light. A vessel being towed shows the same lights, under Rule 24(e), so look ahead of her for the vessel that is towing.

## Sailing vessel underway, with the optional lights aloft

Fair views: 72. Ledger: `lights:sailing-optional`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Red all-round light | 360 | 25(c) | amidships, centreline | 1.50 |
| Green all-round light | 360 | 25(c) | amidships, centreline | 1.33 |
| Green sidelight | 112.5 | 25(a)(i) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 25(a)(i) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 25(a)(ii) | at the stern, centreline | 0.36 |

Rule 25(c): Red over green at the top of the mast is a sailing vessel. She may add these two all-round lights to her sidelights and sternlight, but not to the combined lantern allowed to one under 20 metres. "Red over green, sailing machine" is the rhyme.

## Fishing by trawling, making way

Fair views: 72. Ledger: `lights:trawling-making-way`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Green all-round light | 360 | 26(b)(i) | amidships, centreline | 1.20 |
| White all-round light | 360 | 26(b)(i) | amidships, centreline | 1.00 |
| Green sidelight | 112.5 | 26(b)(iii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 26(b)(iii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 26(b)(iii) | at the stern, centreline | 0.36 |

Rule 26(b): Green over white is trawling, which means dragging a net or other gear through the water. Sidelights and a sternlight are added only when she is making way. She shows no masthead light, so she is under 50 metres: a longer trawler must add one, abaft the green light and higher.

## Fishing by trawling, not making way

Fair views: 72. Ledger: `lights:trawling-not-making-way`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Green all-round light | 360 | 26(b)(i) | amidships, centreline | 1.20 |
| White all-round light | 360 | 26(b)(i) | amidships, centreline | 1.00 |

Rule 26(b): Green over white is trawling. She shows no sidelights and no sternlight, so she is not making way through the water. Rule 26(a) gives a fishing vessel these same lights underway or at anchor, so she adds no anchor light.

## Fishing other than trawling, making way

Fair views: 72. Ledger: `lights:fishing-making-way`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Red all-round light | 360 | 26(c)(i) | amidships, centreline | 1.20 |
| White all-round light | 360 | 26(c)(i) | amidships, centreline | 1.00 |
| Green sidelight | 112.5 | 26(c)(iii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 26(c)(iii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 26(c)(iii) | at the stern, centreline | 0.36 |

Rule 26(c): Red over white is fishing with gear other than a trawl. Sidelights and a sternlight are added only when she is making way. If her gear reaches out more than 150 metres, she shows one more all-round white light on that side, so keep clear of it.

## Fishing other than trawling, not making way

Fair views: 72. Ledger: `lights:fishing-not-making-way`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Red all-round light | 360 | 26(c)(i) | amidships, centreline | 1.20 |
| White all-round light | 360 | 26(c)(i) | amidships, centreline | 1.00 |

Rule 26(c): Red over white is fishing with gear other than a trawl. She shows no sidelights and no sternlight, so she is not making way through the water. Turn the pair over, white over red, and it is a pilot vessel.

## Pilot vessel on duty, underway

Fair views: 72. Ledger: `lights:pilot`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| White all-round light | 360 | 29(a)(i) | amidships, centreline | 1.20 |
| Red all-round light | 360 | 29(a)(i) | amidships, centreline | 1.00 |
| Green sidelight | 112.5 | 29(a)(ii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 29(a)(ii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 29(a)(ii) | at the stern, centreline | 0.36 |

Rule 29(a): White over red at or near the masthead is a vessel on pilotage duty. Underway she adds sidelights and a sternlight, moving or not; at anchor she adds anchor lights instead. Turn the pair over, red over white, and it is a vessel fishing.

## Not under command, making way

Fair views: 72. Ledger: `lights:nuc-making-way`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Red all-round light | 360 | 27(a)(i) | amidships, centreline | 1.20 |
| Red all-round light | 360 | 27(a)(i) | amidships, centreline | 1.00 |
| Green sidelight | 112.5 | 27(a)(iii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 27(a)(iii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 27(a)(iii) | at the stern, centreline | 0.36 |

Rule 27(a): Two all-round red lights in a line is a vessel not under command. Sidelights and a sternlight say she is still making way, though she cannot keep clear of you. From astern she shows two reds and a white, and a vessel aground that is under 50 metres can look the same.

## Not under command, not making way

Fair views: 72. Ledger: `lights:nuc-not-making-way`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Red all-round light | 360 | 27(a)(i) | amidships, centreline | 1.20 |
| Red all-round light | 360 | 27(a)(i) | amidships, centreline | 1.00 |

Rule 27(a): Two all-round red lights and nothing else is a vessel not under command and not making way. Making way, she would add sidelights and a sternlight. A vessel aground shows two reds as well, but always with her anchor light or lights, under Rule 30(d).

## Restricted in her ability to manoeuvre, making way

Fair views: 72. Ledger: `lights:ram-making-way`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Masthead light | 225 | 27(b)(iii) | forward of amidships, centreline | 1.30 |
| Red all-round light | 360 | 27(b)(i) | amidships, centreline | 1.10 |
| White all-round light | 360 | 27(b)(i) | amidships, centreline | 0.93 |
| Red all-round light | 360 | 27(b)(i) | amidships, centreline | 0.76 |
| Green sidelight | 112.5 | 27(b)(iii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 27(b)(iii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 27(b)(iii) | at the stern, centreline | 0.36 |

Rule 27(b): Red, white, red in a line is a vessel restricted in her ability to manoeuvre by the work she is doing, such as laying a buoy or a cable. The masthead light, sidelights and sternlight are added when she is making way.

## Restricted in her ability to manoeuvre, not making way

Fair views: 72. Ledger: `lights:ram-not-making-way`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Red all-round light | 360 | 27(b)(i) | amidships, centreline | 1.10 |
| White all-round light | 360 | 27(b)(i) | amidships, centreline | 0.93 |
| Red all-round light | 360 | 27(b)(i) | amidships, centreline | 0.76 |

Rule 27(b): Red, white, red in a line and nothing else is a vessel restricted in her ability to manoeuvre and not making way. Making way, she would add a masthead light, sidelights and a sternlight. At anchor she would add her anchor light or lights.

## Constrained by her draft

Fair views: 72. Ledger: `lights:constrained-by-draft`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Red all-round light | 360 | 28 | aft, centreline | 1.46 |
| Red all-round light | 360 | 28 | aft, centreline | 1.31 |
| Red all-round light | 360 | 28 | aft, centreline | 1.16 |
| Masthead light | 225 | 23(a)(ii) | aft, centreline | 1.00 |
| Masthead light | 225 | 23(a)(i) | forward, centreline | 0.75 |
| Green sidelight | 112.5 | 23(a)(iii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 23(a)(iii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 23(a)(iv) | at the stern, centreline | 0.36 |

Rule 28: Three all-round red lights in a line, added to the lights of a power-driven vessel, is a vessel constrained by her draft. This is in the International Rules only: the Inland Rules have no such vessel, and their Rule 28 is left blank. The three reds are optional even where the Rule applies.

## Engaged in mineclearance, underway

Fair views: 66. Ledger: `lights:mineclearance`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Masthead light | 225 | 23(a)(i) | forward of amidships, centreline | 1.35 |
| Green all-round light | 360 | 27(f) | forward of amidships, centreline | 1.15 |
| Green all-round light | 360 | 27(f) | forward of amidships, starboard side | 0.95 |
| Green all-round light | 360 | 27(f) | forward of amidships, port side | 0.95 |
| Green sidelight | 112.5 | 23(a)(iii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 23(a)(iii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 23(a)(iv) | at the stern, centreline | 0.36 |

Rule 27(f): Three all-round green lights, one near the foremast head and one at each end of the fore yard, is a vessel clearing mines. She adds them to the lights of a power-driven vessel. It is dangerous to come within 1000 metres of her.

## Towing, tow 200 metres or less

Fair views: 44. Ledger: `lights:towing-200-or-less`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Masthead light | 225 | 24(a)(i) | forward of amidships, centreline | 1.15 |
| Masthead light | 225 | 24(a)(i) | forward of amidships, centreline | 0.95 |
| Towing light | 135 | 24(a)(iv) | at the stern, centreline | 0.54 |
| Green sidelight | 112.5 | 24(a)(ii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 24(a)(ii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 24(a)(iii) | at the stern, centreline | 0.36 |

Rule 24(a): Two masthead lights in one line is a vessel towing, with 200 metres or less from her stern to the after end of the tow. From astern she shows a yellow towing light over her sternlight. A vessel pushing ahead or towing alongside looks the same from forward, under Rule 24(c). From astern that one shows a sternlight alone under the International Rules, and two yellow lights under the Inland Rules.

## Towing, tow over 200 metres

Fair views: 45. Ledger: `lights:towing-over-200`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Masthead light | 225 | 24(a)(i) | forward of amidships, centreline | 1.33 |
| Masthead light | 225 | 24(a)(i) | forward of amidships, centreline | 1.14 |
| Masthead light | 225 | 24(a)(i) | forward of amidships, centreline | 0.95 |
| Towing light | 135 | 24(a)(iv) | at the stern, centreline | 0.54 |
| Green sidelight | 112.5 | 24(a)(ii) | forward of amidships, starboard side | 0.42 |
| Red sidelight | 112.5 | 24(a)(ii) | forward of amidships, port side | 0.42 |
| Sternlight | 135 | 24(a)(iii) | at the stern, centreline | 0.36 |

Rule 24(a): Three masthead lights in one line is a vessel towing, with more than 200 metres from her stern to the after end of the tow. The third light is the warning, so never pass close behind her. From astern a yellow towing light shows over her sternlight, whatever the length of the tow.

## At anchor, under 50 metres

Fair views: 72. Ledger: `lights:anchored-under-50`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| White all-round light | 360 | 30(b) | forward, centreline | 0.80 |

Rule 30(b): One all-round white light is a vessel under 50 metres at anchor. Be careful with it at sea, because a lone white light may also be a sternlight: a power-driven or sailing vessel looks the same from astern. Watch whether it moves before you decide.

## At anchor, probably 50 metres or more

Fair views: 72. Ledger: `lights:anchored-50-or-more`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| White all-round light | 360 | 30(a)(i) | forward, centreline | 1.00 |
| White all-round light | 360 | 30(a)(ii) | at the stern, centreline | 0.50 |

Rule 30(a): An all-round white light forward and a lower one at the stern is a vessel at anchor, probably 50 metres or more. At that length she must show both, and a shorter vessel may. Underway it is the other way about: the after masthead light is the higher one, and sidelights show too.

## Aground, probably 50 metres or more

Fair views: 72. Ledger: `lights:aground-50-or-more`.

| Light, top to bottom | Degrees | Rule | Where | Height |
|---|---|---|---|---|
| Red all-round light | 360 | 30(d)(i) | amidships, centreline | 1.20 |
| Red all-round light | 360 | 30(d)(i) | amidships, centreline | 1.00 |
| White all-round light | 360 | 30(a)(i) | forward, centreline | 0.80 |
| White all-round light | 360 | 30(a)(ii) | at the stern, centreline | 0.50 |

Rule 30(d): Two all-round red lights with the lights of a vessel at anchor is a vessel aground. Two white lights mean she is probably 50 metres or more; a shorter one may show only one. Two reds without any anchor light would be a vessel not under command.
