export const today = {
  overdue: "Overdue",
  noDateYet: "No date",
  dueToday: "Due today",
  dueTomorrow: "Due tomorrow",
  dueOn: (date: string) => `Due ${date}`,
  dueLate: (date: string, days: string) => `Due ${date} · ${days} late`,
  oneDay: "1 day",
  manyDays: (n: number) => `${n} days`,
};
