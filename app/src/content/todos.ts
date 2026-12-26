export const todos = {
  title: "To-dos",
  views: "To-do views",
  viewSoon: "Soon",
  viewByGoal: "By goal",
  viewAll: "All",
  moreNoDate: (count: number) =>
    count === 1 ? "1 more has no date" : `${count} more have no date`,
  emptyToday: "No to-dos due today",
  emptySoon: "No to-dos due soon",
  emptyNoDate: "Every to-do has a date",
  emptyOnHold: "No to-dos on hold",
  emptyByGoal: "No to-dos move you toward a goal yet",
  emptyAll: "No to-dos",
  doneOn: (subject: string) => `Done. It is on the ${subject} timeline.`,
  doneOnGoal: (subject: string, goal: string) =>
    `Done. It is on the ${subject} timeline and counts toward ${goal}.`,
  doneBack: (day: string) => `Done. Back ${day}`,
  skippedBack: (day: string) => `Skipped. Back ${day}`,
  every: (rule: string) => `Every ${rule}`,
  everyOn: (rule: string, day: string) => `Every ${rule} · ${day}`,
  followUp: "Follow-up",
};
