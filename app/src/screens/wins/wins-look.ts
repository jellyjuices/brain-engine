import { TrophyIcon } from "@phosphor-icons/react";
import { kindLook, type KindLook } from "@/lib/notes/kinds.ts";

export const WINS_LOOK: KindLook = { ...kindLook("other"), icon: TrophyIcon };
