export const GROWTH_WORDS = {
  title: "K1 · Then and now, in the Brain tab",
  scenario: "Scenario",
  scenarios: [
    { value: "pairs", label: "With changes" },
    { value: "none", label: "No changes yet" },
  ],
  onlyMe: "This mock opens only the pages in Me",
  view: "Then and now",
  viewSub: "Your own words about yourself, from your intake answers.",
  pairs: (n: number) => `${n === 1 ? "1 change" : `${n} changes`} in what you say about yourself`,
  noPairs: "No changes yet",
  noPairsBody:
    "If an intake shows you an old answer and you now see it another way, both answers show here.",
  first: "You said",
  changed: "Later, different",
  same: "Later, the same",
  settled: "You looked back twice and it was the same.",
};
