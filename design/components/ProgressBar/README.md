# ProgressBar

A rounded bar for quiz progress (12px) and topic mastery (8px, class `thin`).

- Track `track`; fill `progress` while working through, `quiz-ready` with class `ready` once every question has been seen, `correct` with class `mastered` once the mastery quiz is passed.
- Give it `role="img"` and an `aria-label` in words ("21 of 33 seen"). The status text beside it says the same, so colour is never the only signal.
- The consumer provides the percentage as the fill's width.
