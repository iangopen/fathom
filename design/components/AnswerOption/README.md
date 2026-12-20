# AnswerOption

One multiple-choice answer: a letter badge and the answer text, in a list or two columns.

- Container `fx-opts`. Add `two` only when every option fits on one line at the current width; measure after render and fall back to the list if any option wraps.
- Each option is a `<button type="button" class="fx-opt">` with a `fx-key` badge (A, B, C, D) and the answer text in `answer` style.
- States: resting (`outline` border, one constant colour); picked (`aria-pressed="true"`: `selected` border and solid badge); after checking, the right answer gets `is-correct` and a tick in its badge, a wrong pick `is-wrong` and a cross.
- After checking, mark every option `aria-disabled="true"` (not `disabled`, which drops focus) and add the state in words for screen readers: ", correct answer" or ", your answer, incorrect".
- Never colour alone: the tick and cross carry the result too.
- The consumer provides the options in shuffled order and decides correctness on the option text, never its position.
