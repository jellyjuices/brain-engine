import { useState } from "react";
import { EyeIcon, EyeSlashIcon } from "@/components/icons/phosphor/index.ts";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { copy } from "@/content/index.ts";
import lock from "@/screens/lock/lock.module.css";

export interface GoOnlinePasswordProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function GoOnlinePassword({ label, value, onChange }: GoOnlinePasswordProps) {
  const [shown, setShown] = useState(false);
  return (
    <div className={lock.field}>
      <input
        type={shown ? "text" : "password"}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder={label}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <IconButton
        type="button"
        icon={shown ? EyeSlashIcon : EyeIcon}
        label={shown ? copy.lock.hidePassword : copy.lock.showPassword}
        pressed={shown}
        onClick={() => setShown(!shown)}
      />
    </div>
  );
}
