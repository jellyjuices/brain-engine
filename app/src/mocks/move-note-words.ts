export const MOVE_WORDS = {
  q1: "Q1 · Move a note",
  scenario: "Sample data",
  scenarios: [
    { value: "links", label: "With links" },
    { value: "none", label: "No links" },
    { value: "taken", label: "Name taken" },
    { value: "offline", label: "Offline" },
  ],
  pickTitle: (name: string) => `Move ${name} to`,
  moved: (name: string, place: string) => `Moved ${name} to ${place}`,
  follow: (count: number, name: string) =>
    count === 1 ? `1 link follows ${name}` : `${count} links follow ${name}`,
  taken: (name: string, place: string) => `Could not move ${name} to ${place}`,
  takenDetail: (name: string, place: string, from: string) =>
    `${place} already has a note named ${name}. ${name} stays in ${from}.`,
  openOther: "Open it",
  opens: (title: string) => `Opens ${title}`,
  notInMock: "This part works as it does today",
};
