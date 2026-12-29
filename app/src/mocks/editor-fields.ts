import { toStored } from "@/lib/notes/model.ts";

export const SAMPLE_NOTES = [
  { path: "people/mika-laine.md", type: "Person", title: "Mika Laine" },
  { path: "people/noor-haddad.md", type: "Person", title: "Noor Haddad" },
  { path: "groups/laine-family.md", type: "Group", title: "Laine family" },
  { path: "places/rec-centre.md", type: "Place", title: "Rec centre" },
  { path: "projects/kitchen-reno.md", type: "Project", title: "Kitchen reno" },
  { path: "areas/health.md", type: "Area", title: "Health" },
  { path: "events/piano-recital.md", type: "Event", title: "Piano recital" },
  { path: "things/road-bike.md", type: "Thing", title: "Road bike" },
].map(toStored);
