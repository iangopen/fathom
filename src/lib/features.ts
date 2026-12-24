// The Mastery page and the topic screens under it, hidden until the library
// behind them is finished. False takes away every way there: the masthead
// button and the front page's mention. The page, its routes and the ledger are
// all still in place, and true brings the ways back.
//
// Tests that walk those screens turn it on with vi.mock, and check:layout
// builds a second copy with it on, so they stay checked while hidden.
export const MASTERY_SHOWN: boolean = false;
