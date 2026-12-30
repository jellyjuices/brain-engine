import { TrophyIcon } from "@/components/icons/phosphor/index.ts";
import { kindLook, type KindLook } from "@/lib/notes/kinds.ts";

export const WINS_LOOK: KindLook = { ...kindLook("other"), icon: TrophyIcon };
