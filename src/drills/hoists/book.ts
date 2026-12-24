// The code book: a short one, taken word for word from Pub. 102, International
// Code of Signals, US edition, revised 2020, with the page each signal is on.
// Its order and headings are the book's, so the medical signals (chapter 3) come
// after the general ones. The spelling is the book's too.
//
// To add a signal: one line, [code, page, meaning], in code order under the
// heading the book prints it under, copied exactly. Leave out a signal that has
// a blank to fill in or that sends the reader to a table, because neither can be
// answered from here. No two meanings may be alike. Then run
// hoistsTable.test.ts with -u, which prints docs/flag-hoists.md again.

type Entry = [code: string, page: number, meaning: string];

export const BOOK: { title: string; topics: { title: string; signals: Entry[] }[] }[] = [
  {
    title: 'Distress—Emergency',
    topics: [
      { title: 'Abandon', signals: [
        ['AC', 27, 'I am abandoning my vessel.'],
        ['AE2', 27, 'I shall abandon my vessel unless you will remain by me, ready to assist.'],
        ['AF', 27, 'I do not intend to abandon my vessel.'],
        ['AG', 27, 'You should abandon your vessel as quickly as possible.'],
      ] },
      { title: 'Accident—Doctor—Injured/sick', signals: [
        ['AL', 28, 'I have a doctor on board.'],
        ['AM', 28, 'Have you a doctor?'],
        ['AN', 28, 'I need a doctor.'],
        ['AN1', 28, 'I need a doctor; I have severe burns.'],
        ['AO1', 28, 'How many injured?'],
      ] },
      { title: 'Aircraft-helicopter', signals: [
        ['BB', 29, 'You may alight on my deck.'],
        ['BR2', 31, 'I require a helicopter urgently with a doctor.'],
        ['BV', 31, 'I cannot send a helicopter.'],
      ] },
      { title: 'Assistance', signals: [
        ['CB', 31, 'I require immediate assistance.'],
        ['CB4', 32, 'I require immediate assistance; I am aground.'],
        ['CB6', 32, 'I require immediate assistance; I am on fire.'],
        ['CB7', 32, 'I require immediate assistance; I have sprung a leak.'],
        ['CB8', 32, 'I require immediate assistance; propeller shaft is broken.'],
        ['CJ', 32, 'Do you require assistance?'],
        ['CP', 33, 'I am (or vessel indicated is) proceeding to your assistance.'],
        ['CV2', 33, 'May I assist you?'],
      ] },
      { title: 'Boats—Rafts', signals: [
        ['CW8', 34, 'Boat/raft has capsized.'],
        ['CZ', 35, 'You should make a lee for the boat(s)/raft(s).'],
        ['DD', 35, 'Boats are not allowed to come alongside.'],
        ['DH', 35, 'I have no boat/raft.'],
      ] },
      { title: 'Disabled—Drifting—Sinking', signals: [
        ['DV', 36, 'I am drifting.'],
      ] },
      { title: 'Distress', signals: [
        ['ED', 37, 'Your distress signals are understood.'],
        ['EL1', 38, 'What is the position of vessel in distress?'],
        ['EP', 39, 'I have lost sight of you.'],
      ] },
      { title: 'Position', signals: [
        ['EU1', 39, 'What is your present position?'],
        ['EW4', 39, 'My position is ascertained by radar.'],
        ['EX', 39, 'My position is doubtful.'],
        ['FC1', 40, 'You should indicate your position by rockets or flares.'],
        ['FC5', 40, 'You should indicate your position by smoke signal.'],
      ] },
      { title: 'Search and rescue', signals: [
        ['FO', 42, 'I will keep close to you.'],
        ['GA', 43, 'I cannot continue to search.'],
        ['GN3', 44, 'Can you take off persons?'],
        ['GT1', 44, 'Look out for rocket line.'],
        ['GW', 44, 'Man overboard. Please take action to pick him up (position to be indicated if necessary).'],
        ['GZ', 45, 'All persons saved.'],
      ] },
      { title: 'Survivors', signals: [
        ['HL1', 45, 'I am still looking for survivors.'],
        ['HM2', 45, 'Survivors are in good condition.'],
      ] },
    ],
  },
  {
    title: 'Casualties—Damages',
    topics: [
      { title: 'Collision', signals: [
        ['HV', 47, 'Have you been in collision?'],
        ['HW5', 47, 'I have (or vessel indicated has) collided with navigation buoy.'],
      ] },
      { title: 'Damages—Repairs', signals: [
        ['IA9', 48, 'I have received damage to propellers.'],
        ['IB3', 48, 'I have not received any damage.'],
        ['IL', 49, 'I can only proceed at slow speed.'],
      ] },
      { title: 'Diver—Underwater operations', signals: [
        ['IN1', 49, 'I require a diver to clear propeller.'],
      ] },
      { title: 'Fire—Explosion', signals: [
        ['IT', 49, 'I am on fire.'],
        ['IV', 50, 'Where is the fire?'],
        ['IW', 50, 'Fire is under control.'],
        ['JA7', 50, 'I require water pumps.'],
        ['JB', 50, 'There is danger of explosion.'],
      ] },
      { title: 'Grounding—Beaching—Refloating', signals: [
        ['JI', 51, 'Are you aground?'],
        ['JL', 52, 'You are running the risk of going aground.'],
        ['JO', 52, 'I am afloat.'],
        ['JR3', 53, 'I expect (or vessel indicated expects) to refloat when tide rises.'],
      ] },
      { title: 'Leak', signals: [
        ['JW', 54, 'I have sprung a leak.'],
        ['JY3', 54, 'Leak has been stopped.'],
      ] },
      { title: 'Towing—Tugs', signals: [
        ['KG', 55, 'Do you require a tug(s)?'],
        ['KK', 55, 'Towing is impossible under present weather conditions.'],
        ['KM1', 55, 'Shall I take you in tow?'],
        ['KT', 56, 'You should send me a towing hawser.'],
        ['LA', 57, 'Towing hawser/cable has parted.'],
        ['LG7', 58, 'You should cast off hawser(s).'],
      ] },
    ],
  },
  {
    title: 'Aids to navigation—Navigation—Hydrography',
    topics: [
      { title: 'Aids to navigation', signals: [
        ['LS', 60, 'Bar is dangerous.'],
      ] },
      { title: 'Canal—Channel—Fairway', signals: [
        ['MB1', 61, 'You should keep on the starboard side of the channel/fairway.'],
      ] },
      { title: 'Dangers to navigation—Warnings', signals: [
        ['MM1', 63, 'Wreck is buoyed.'],
        ['MP', 63, 'I am in shallow water. Please direct me how to navigate.'],
        ['NC', 65, 'I am in distress and require immediate assistance.'],
        ['NE', 65, 'You should proceed with great caution.'],
      ] },
      { title: 'Depth—Draft', signals: [
        ['NL1', 66, 'Is there sufficient depth of water?'],
        ['NT', 67, 'What is your draft?'],
        ['NT8', 67, 'What is your draft forward?'],
        ['NT9', 67, 'What is your draft aft?'],
        ['OG', 68, 'To what draft could you lighten?'],
      ] },
      { title: 'Electronic navigation', signals: [
        ['OI', 68, 'I have no radar.'],
        ['OO', 69, 'My radio direction finder is inoperative.'],
      ] },
      { title: 'Navigation lights—Searchlight', signals: [
        ['PD', 70, 'Your navigation light(s) is (are) not visible.'],
      ] },
      { title: 'Navigating and steering instructions', signals: [
        ['PI', 71, 'You should maintain your present course.'],
        ['PM', 71, 'You should follow in my wake (or wake of vessel indicated).'],
        ['PP', 72, 'Keep well clear of me.'],
        ['PP2', 72, 'Do not pass ahead of me.'],
      ] },
      { title: 'Tide', signals: [
        ['PT', 72, 'What is the state of the tide?'],
        ['QC', 73, 'You should wait until high water.'],
      ] },
    ],
  },
  {
    title: 'Maneuvers',
    topics: [
      { title: 'Ahead—Astern', signals: [
        ['QD', 74, 'I am going ahead.'],
        ['QG', 74, 'You should go ahead.'],
        ['QL2', 74, 'You should go full speed astern.'],
      ] },
      { title: 'Alongside', signals: [
        ['QN1', 75, 'You should come alongside my port side.'],
        ['QO', 75, 'You should not come alongside.'],
      ] },
      { title: 'To anchor—Anchor(s)—Anchorage', signals: [
        ['QU', 75, 'Anchoring is prohibited.'],
        ['QX', 75, 'I request permission to anchor.'],
        ['RA', 76, 'My anchor is foul.'],
        ['RB1', 76, 'You appear to be dragging your anchor.'],
        ['RE', 76, 'You should change your anchorage/berth. It is not safe.'],
      ] },
      { title: 'Engines—Propeller', signals: [
        ['RN', 77, 'My engines are out of action.'],
        ['RO1', 77, 'My propeller is fouled by hawser or rope.'],
      ] },
      { title: 'Landing—Boarding', signals: [
        ['RR', 77, 'This is the best place to land.'],
      ] },
      { title: 'Proceed—Underway', signals: [
        ['RV2', 78, 'You should proceed into port.'],
        ['SC1', 79, 'I am ready to get underway.'],
      ] },
      { title: 'Speed', signals: [
        ['SL', 80, 'What is your present speed?'],
      ] },
    ],
  },
  {
    title: 'Miscellaneous',
    topics: [
      { title: 'Fishery', signals: [
        ['TP', 84, 'Fishing gear has fouled my propeller.'],
      ] },
      { title: 'Pilot', signals: [
        ['UB', 85, 'You should heave to or anchor until pilot arrives.'],
        ['UC', 85, 'Is a pilot available in this place (or place indicated)?'],
        ['UF', 85, 'You should follow pilot boat (or vessel indicated).'],
        ['UH', 85, 'Can you lead me into port?'],
        ['UI', 85, 'Sea is too rough; pilot boat cannot get off to you.'],
        ['UJ', 85, 'Make a starboard lee for the pilot boat.'],
      ] },
      { title: 'Port—Harbor', signals: [
        ['UN1', 85, 'May I enter harbor?'],
      ] },
      { title: 'Miscellaneous', signals: [
        ['UT', 86, 'Where are you bound for?'],
        ['UW', 87, 'I wish you a pleasant voyage.'],
      ] },
    ],
  },
  {
    title: 'Meteorology—Weather',
    topics: [
      { title: 'Gale—Storm—Tropical storm', signals: [
        ['VL', 89, 'Tropical storm (cyclone, hurricane, typhoon) is approaching. You should take appropriate precautions.'],
      ] },
      { title: 'Ice—Icebergs', signals: [
        ['VQ0', 89, 'No ice.'],
        ['VV', 91, 'Ice patrol ship is not on station.'],
      ] },
      { title: 'Atmospheric pressure—Temperature', signals: [
        ['WP1', 92, 'Barometer is falling rapidly.'],
      ] },
      { title: 'Visibility—Fog', signals: [
        ['XL', 94, 'Visibility is decreasing.'],
      ] },
      { title: 'Weather—Weather forecast', signals: [
        ['XT3', 95, 'What weather is expected?'],
        ['XU', 95, 'You should wait until the weather moderates.'],
      ] },
      { title: 'Wind', signals: [
        ['XZ3', 95, 'The wind is increasing.'],
      ] },
    ],
  },
  {
    title: 'Communications',
    topics: [
      { title: 'Cancel', signals: [
        ['YN', 98, 'Cancel my last signal/message.'],
      ] },
      { title: 'Communicate', signals: [
        ['YY', 99, 'I wish to communicate by VHF radiotelephony on channel indicated.'],
      ] },
      { title: 'Reception—Transmission', signals: [
        ['ZL', 100, 'Your signal has been received but not understood.'],
      ] },
      { title: 'Repeat', signals: [
        ['ZQ', 100, 'Your signal appears incorrectly coded. You should check and repeat the whole.'],
      ] },
    ],
  },
  {
    title: 'Request for medical assistance',
    topics: [
      { title: 'Request—General information', signals: [
        ['MAA', 107, 'I request urgent medical advice.'],
      ] },
      { title: 'Description of patient', signals: [
        ['MAO', 107, 'General condition of the patient is good.'],
      ] },
      { title: 'General symptoms', signals: [
        ['MBY', 109, 'The pulse rate is irregular.'],
        ['MCC', 109, 'The pulse is too weak to count.'],
        ['MCU', 110, 'Patient is unconscious.'],
        ['MDL', 110, 'Pain is severe.'],
      ] },
      { title: 'Particular symptoms', signals: [
        ['MFE', 112, 'Bleeding is severe.'],
        ['MMK', 118, 'Should patient be isolated?'],
        ['MOC', 120, 'Patient is suffering from seasickness.'],
      ] },
      { title: 'Progress report', signals: [
        ['MPF', 121, 'Patient is improving.'],
      ] },
    ],
  },
  {
    title: 'Medical advice',
    topics: [
      { title: 'Special treatment', signals: [
        ['MRL', 123, 'Commence artificial respiration immediately.'],
      ] },
      { title: 'General instructions', signals: [
        ['MVG', 127, 'Keep patient warm.'],
        ['MVP', 127, 'You should land your patient at the earliest opportunity.'],
      ] },
    ],
  },
];

export interface Signal {
  code: string;
  page: number;
  meaning: string;
}

const signal = ([code, page, meaning]: Entry): Signal => ({ code, page, meaning });

export const SIGNALS: Signal[] = BOOK.flatMap((s) => s.topics.flatMap((t) => t.signals.map(signal)));

export const cite = (s: Signal): string => `Pub. 102, p. ${s.page}`;

// The search box filters the list and does nothing more: a signal stays when its
// code starts with what was typed, or when every word typed starts a word of it.
// Nothing is corrected, ranked or suggested.
export function matches(s: Signal, query: string): boolean {
  const typed = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const words = `${s.code} ${s.meaning}`.toLowerCase().split(/[^a-z0-9]+/);
  return s.code.toLowerCase().startsWith(typed.join('')) || typed.every((t) => words.some((w) => w.startsWith(t)));
}
