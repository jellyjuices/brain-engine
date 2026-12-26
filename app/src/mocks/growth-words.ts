export const GROWTH_WORDS = {
  title: "K1 · Timeline of your own answers, in Me",
  scenario: "Scenario",
  scenarios: [
    { value: "older", label: "Old and new answers" },
    { value: "first", label: "First answers only" },
    { value: "none", label: "No answers" },
  ],
  onlyMe: "This mock opens only the pages in Me",
  about: "Your own answers about yourself, old and new.",
  earlier: (date: string) => `Earlier · ${date}`,
};
