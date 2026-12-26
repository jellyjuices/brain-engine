// @vitest-environment node
import { expect, it } from "vitest";
import { tagsInText } from "@/lib/notes/tags-in-text.ts";
import { note } from "../../helpers.ts";

const SHED = "projects/garden-shed.md";
const cases = [
  {
    name: "a tag that is only in the frontmatter shows as the last line",
    path: SHED,
    body: "Cedar lasts.\n",
    tags: ["garden", "wood"],
    want: { text: "Cedar lasts.\n\n#garden #wood\n", tags: [] },
  },
  {
    name: "a last line that holds only tags takes the new tag",
    path: SHED,
    body: "#paint\n\nCedar lasts.\n\n#wood\n",
    tags: ["garden"],
    want: { text: "#paint\n\nCedar lasts.\n\n#wood #garden\n", tags: [] },
  },
  {
    name: "a tag that is also in the text shows once",
    path: SHED,
    body: "Cedar lasts. #Garden\n",
    tags: ["garden"],
    want: { text: "Cedar lasts. #Garden\n", tags: [] },
  },
  {
    name: "tag text in a code block or a link is not a tag",
    path: SHED,
    body: "```\n#garden\n```\n[Plans #wood](https://example.org/a)\n",
    tags: ["garden", "wood"],
    want: {
      text: "```\n#garden\n```\n[Plans #wood](https://example.org/a)\n\n#garden #wood\n",
      tags: [],
    },
  },
  {
    name: "a tag on a to-do line stays a tag of that line",
    path: SHED,
    body: "- [ ] Buy nails #garden",
    tags: ["garden"],
    want: { text: "- [ ] Buy nails #garden\n\n#garden\n", tags: [] },
  },
  {
    name: "a code block with no end keeps the tag in the frontmatter",
    path: SHED,
    body: "```\nnpm start",
    tags: ["garden"],
    want: { text: "```\nnpm start", tags: ["garden"] },
  },
  {
    name: "a tag that cannot be a #word stays in the frontmatter",
    path: SHED,
    body: "Cedar lasts.",
    tags: ["2026"],
    want: { text: "Cedar lasts.", tags: ["2026"] },
  },
  {
    name: "an empty note shows only its tags",
    path: SHED,
    body: "",
    tags: ["garden"],
    want: { text: "#garden", tags: [] },
  },
  {
    name: "a note in Me hides intake and keeps it in the frontmatter",
    path: "me/energy.md",
    body: "Mornings are best.",
    tags: ["intake", "health"],
    want: { text: "Mornings are best.\n\n#health\n", tags: ["intake"] },
  },
  {
    name: "a note outside Me shows intake as each other tag",
    path: SHED,
    body: "Cedar lasts.",
    tags: ["intake"],
    want: { text: "Cedar lasts.\n\n#intake\n", tags: [] },
  },
];

it.each(cases)("$name", ({ path, body, tags, want }) => {
  expect(tagsInText(note(path, body, { tags }))).toEqual(want);
});
