# TopicCard

One topic inside a hub section tile, showing its mastery stage.

- A section is a `fx-tile` (surface, `radius-card`, `shadow-card`) with a `section-title` heading; each topic is a `<button class="fx-card">` inside it.
- Three stages, each with words, never colour alone:
  1. Working through: status "21 of 33 seen", bar in `progress`.
  2. Every question seen: class `ready`, status "Quiz ready", or "Quiz ready, best 11 of 14" once attempted; bar full in `quiz-ready`.
  3. Mastery quiz passed: class `mastered`, a tick and "Mastered", bar full in `correct`.
- Keep status lines short. The number needed to pass belongs on the quiz screen, not the card.
- Mastery quiz rules the consumer applies: a run of two thirds of the topic's questions (at least 5, at most the topic size); every answer must be right; a wrong answer lets the quiz finish but fails it; keep the best score.
