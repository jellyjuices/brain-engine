import "goose-ds/styles.css";
import "@/styles/goose-theme.css";
import "@/styles/global.css";
import {
  BookOpenIcon,
  ChatCircleDotsIcon,
  CheckSquareIcon,
  DotsThreeIcon,
  FileTextIcon,
  HouseIcon,
  PackageIcon,
  UserIcon,
} from "@/components/icons/phosphor/index.ts";
import { createRoot } from "react-dom/client";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { TabBar } from "@/shell/tab-bar/tab-bar.tsx";
import { trackViewport } from "@/lib/platform/viewport.ts";

const KINDS = [
  { shape: "todo", icon: CheckSquareIcon, title: "To-do" },
  { shape: "journal", icon: BookOpenIcon, title: "Journal" },
  { shape: "person", icon: UserIcon, title: "Person" },
  { shape: "place", icon: HouseIcon, title: "Place" },
  { shape: "thing", icon: PackageIcon, title: "Thing" },
  { shape: "resource", icon: FileTextIcon, title: "Resource" },
  { shape: "intake", icon: ChatCircleDotsIcon, title: "Intake" },
  { shape: "other", icon: DotsThreeIcon, title: "Other" },
] as const;

trackViewport();

const host = document.getElementById("root");
if (host)
  createRoot(host).render(
    <div className="shell">
      <main className="preview-main">
        <List variant="outlined">
          {KINDS.map((k) => (
            <ListRow key={k.shape} shape={k.shape} icon={k.icon} title={k.title} />
          ))}
        </List>
      </main>
      <TabBar />
    </div>,
  );
