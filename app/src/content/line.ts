export const line = {
  move: "Move",
  pickSubject: "Pick a subject",
  findSubject: "Find a subject",
  findTag: "Find or add a tag",
  addTag: (words: string) => `Add ${words} as a tag`,
  moved: (name: string) => `Moved to ${name}`,
  noRoom: "That line is not on the page any more.",
  tags: "Manage tags",
  tagsSaved: "Tags saved",
} as const;
