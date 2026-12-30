export const MOVE_LINE_WORDS = {
  q1: "Q1 · Move a note line",
  q2: "Q2 · Move a note line, or add the new subject",
  views: [
    { value: "online", label: "Online" },
    { value: "offline", label: "Offline" },
  ],
  subjects: "Subjects",
  editor: "Opens the page editor",
  options: "Opens the page options",
  sameName: (title: string, kind: string) => `${title} (${kind})`,
};
