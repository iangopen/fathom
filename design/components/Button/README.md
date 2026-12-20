# Button

The main action on a screen: Check, Continue, Start quiz. One gold button per view.

- Class `fx-btn`; add `wide` to fill the card (Check and Continue under the answers), `ghost` for a secondary action.
- Fill is `button`, label `on-button` (7.1:1), shape `radius-control`, 52px tall, `button` text style. Flat: no raised bottom edge, no shadow.
- The consumer provides the label and the click handler. Use a real `<button type="button">`.
- Keep it enabled. When an answer is missing, show "Pick an answer first" under it in `wrong` instead of disabling it.
- Focus: 3px `focus` outline, 2px offset.
