import React, { useEffect, useState } from 'react';
import { ledgerSaveFailed, subscribeLedgerSave } from '../lib/progress';

// A short, calm line when the progress ledger cannot be saved (storage full
// or blocked; audit F-09). Shown at most once per page session: the first
// failure brings it up, a later successful save or "Dismiss" takes it down,
// and it does not come back until the app is reloaded. Existing classes only -
// no new styling (the redesign is a separate session).

let shownThisSession = false;

export function SaveNotice() {
  const [open, setOpen] = useState(() => {
    if (shownThisSession || !ledgerSaveFailed()) return false;
    shownThisSession = true;
    return true;
  });

  useEffect(
    () =>
      subscribeLedgerSave((failed) => {
        if (failed && !shownThisSession) {
          shownThisSession = true;
          setOpen(true);
        } else if (!failed) {
          setOpen(false);
        }
      }),
    [],
  );

  return (
    <div role="status" aria-live="polite">
      {open && (
        <p className="ct-panel ct-measure ct-fade" style={{ margin: '16px 0 0', fontSize: 15, lineHeight: 1.55 }}>
          Progress isn&apos;t being saved on this device right now - the browser&apos;s
          storage is full or switched off. You can keep drilling, but answers from now on may
          not be kept.{' '}
          <button type="button" className="ct-link" onClick={() => setOpen(false)}>
            Dismiss
          </button>
        </p>
      )}
    </div>
  );
}

// Tests only: a fresh page session.
export function resetSaveNoticeForTests(): void {
  shownThisSession = false;
}
