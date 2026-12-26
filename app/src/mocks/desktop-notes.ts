import { bodyWithTag } from "@shared/tags/index.ts";
import {
  addDays,
  niceDate,
  slugOf,
  todayIso,
  toStored,
  type StoredNote,
} from "@/lib/notes/model.ts";

type NoteStart = Partial<Omit<StoredNote, "path" | "title" | "type">>;

export function inDays(days: number): string {
  return addDays(todayIso(), days);
}

export function sampleNote(
  path: string,
  type: string,
  title: string,
  { tags = [], body = "", ...more }: NoteStart = {},
): StoredNote {
  const { area } = more;
  return toStored({
    path,
    type,
    title,
    modified: inDays(-4),
    hash: slugOf(path),
    ...more,
    body: tags.reduce((text, tag) => bodyWithTag(text, tag), body).trim(),
    meta: { ...(area && { area }), ...more.meta },
  });
}

function section(heading: string, lines: string[]): string {
  return [`# ${heading}`, "", ...lines].join("\n");
}

export function bodyOf(parts: Record<string, string[]>): string {
  return Object.entries(parts)
    .map(([heading, lines]) => section(heading, lines))
    .join("\n\n");
}

const TOWARD_KITCHEN = "toward [Cook at home again](../goals/cook-at-home-again.md)";

function subjects(): StoredNote[] {
  return [
    sampleNote("areas/career.md", "Area", "Career", {
      description: "Work, clients and what comes next",
      body: bodyOf({
        "To-dos": [
          `- [ ] Send the December invoices · due ${inDays(0)} · priority high`,
          `- [ ] Update the client list · due ${inDays(6)}`,
          "- [ ] Read the pension letter",
        ],
      }),
    }),
    sampleNote("areas/health.md", "Area", "Health", {
      description: "Sleep, food and check-ups",
      body: bodyOf({
        "To-dos": [`- [ ] Book the eye test · due ${inDays(-2)}`],
      }),
    }),
    sampleNote("areas/home.md", "Area", "Home", {
      description: "The house and the garden",
      body: bodyOf({
        "To-dos": ["- [ ] Change the smoke alarm batteries · every 6 months"],
      }),
    }),
    sampleNote("projects/kitchen-reno.md", "Project", "Kitchen reno", {
      description: "New counters and a deeper sink",
      area: "home",
      tags: ["home", "money"],
      body: bodyOf({
        People: [
          "- [Theo Brandt](../people/theo-brandt.md) · contractor",
          "- [Ines Okafor](../people/ines-okafor.md) · lends the tile cutter",
        ],
        "To-dos": [
          `- [ ] Measure the wall behind the stove · due ${inDays(0)} · ${TOWARD_KITCHEN}`,
          `- [ ] Pay the deposit for the counters · due ${inDays(3)} · priority high`,
          "- [ ] Tile samples from the store · waiting · with [Theo Brandt](../people/theo-brandt.md)",
          "- [ ] Sell the old sink · someday",
        ],
        Notes: [
          `- ${inDays(-1)} · The green tile is in stock at the store on the corner`,
          `- ${inDays(-6)} · Theo can start the week after New Year`,
        ],
      }),
    }),
    sampleNote("projects/spring-garden.md", "Project", "Spring garden", {
      description: "Raised beds by the south fence",
      area: "home",
      body: bodyOf({
        "To-dos": [`- [ ] Order seeds for the raised beds · due ${inDays(12)}`],
        Topics: ["- [Composting](../topics/composting.md)"],
      }),
    }),
    sampleNote("groups/swim-club.md", "Group", "Swim club", {
      description: "Saturday mornings at the rec centre",
      body: bodyOf({ Places: ["- [Rec centre](../places/rec-centre.md)"] }),
    }),
    sampleNote("groups/laine-family.md", "Group", "Laine family", {
      description: "Mika, Aino and the two boys",
    }),
    sampleNote("places/rec-centre.md", "Place", "Rec centre", {
      description: "Pool, sauna and the quiet café",
      body: "Open from 7 to 2 on weekdays. The early swim starts again in January.",
    }),
    sampleNote("things/old-van.md", "Thing", "Old van", {
      description: "Needs new tires before spring",
      body: bodyOf({ "To-dos": ["- [ ] Compare prices for winter tires"] }),
    }),
    sampleNote("things/road-bike.md", "Thing", "Road bike", {
      description: "In the shed until April",
      tags: ["money"],
    }),
    sampleNote("topics/composting.md", "Topic", "Composting", {
      description: "What goes in and what does not",
      body: "Two parts brown, one part green. Turn it every second week.",
    }),
    sampleNote("topics/pour-over-coffee.md", "Topic", "Pour-over coffee", {
      description: "Grind, water and time",
      body: "18 g of coffee, 300 g of water, 3 minutes.",
    }),
  ];
}

function people(): StoredNote[] {
  return [
    sampleNote("people/ines-okafor.md", "Person", "Ines Okafor", {
      description: "Neighbour. Lends tools and plants tomatoes",
      tags: ["neighbours"],
      body: bodyOf({ "To-dos": [`- [ ] Return the ladder to Ines · due ${inDays(1)}`] }),
    }),
    sampleNote("people/mika-laine.md", "Person", "Mika Laine", {
      description: "Friend from the swim club",
      tags: ["family"],
      meta: { birthday: "1988-03-14", link: "groups/laine-family.md" },
      body: [
        "Mika likes the **early** swim at the rec centre.",
        "",
        "- Allergic to cashews",
        "- Wants to switch to the clinic near the school",
        "",
        bodyOf({
          Groups: ["- [Swim club](../groups/swim-club.md)"],
          "To-dos": [
            `- [ ] Call the clinic about new patients #health · due ${inDays(0)} · priority high`,
          ],
          Notes: [`- ${inDays(-6)} · Asked about the piano recital in January`],
        }),
      ].join("\n"),
    }),
    sampleNote("people/noor-haddad.md", "Person", "Noor Haddad", {
      description: "Runs the studio on the second floor",
      tags: ["work"],
      body: bodyOf({ "To-dos": ["- [ ] Send Noor the contract notes · waiting"] }),
    }),
    sampleNote("people/theo-brandt.md", "Person", "Theo Brandt", {
      description: "Contractor for the kitchen",
      tags: ["home"],
      body: bodyOf({
        "To-dos": [`- [ ] Ask Theo for the final price · due ${inDays(4)}`],
        Notes: [`- ${inDays(-3)} · Theo comes back from Lisbon on ${niceDate(inDays(10))}`],
      }),
    }),
  ];
}

export function subjectNotes(): StoredNote[] {
  return [...subjects(), ...people()];
}
