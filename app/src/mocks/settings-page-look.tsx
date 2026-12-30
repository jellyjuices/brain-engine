import type { CSSProperties } from "react";
import {
  CaretDownIcon,
  CheckIcon,
  PaletteIcon,
  ShapesIcon,
  SparkleIcon,
  TextAaIcon,
  TextTIcon,
} from "@/components/icons/phosphor/index.ts";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow, type ListRowProps } from "@/components/list/list-row.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { LOOKS } from "../../tokens/look.ts";
import { SETTINGS_WORDS } from "./settings-page-data.ts";
import { BrainIdentity } from "./settings-page-identity.tsx";
import {
  dialTitle,
  LOOK_CHOICES,
  LOOK_WORDS,
  lookColour,
  lookId,
  lookName,
} from "./settings-page-look-data.ts";
import { DIALS, type LookDial } from "./settings-page-look-dials.ts";
import { OpenRow } from "./settings-page-nest.tsx";
import type { SettingsSample } from "./settings-page-state.ts";
import styles from "./settings-page.module.css";

function pickDial(dial: LookDial, current: string) {
  const { title, options } = DIALS[dial];
  return openSheet<string>(title, (finish) => (
    <>
      <SheetHead title={title} />
      <MenuGroups
        groups={[
          options.map((option) => ({
            ...option,
            selected: option.id === current,
            onClick: () => finish(option.id),
          })),
        ]}
      />
    </>
  ));
}

function DialRow({
  dial,
  sample,
  icon,
}: { dial: LookDial; sample: SettingsSample } & Pick<ListRowProps, "icon">) {
  const { look, setLook } = sample;

  async function choose() {
    const picked = await pickDial(dial, look[dial]);
    if (picked) setLook({ ...look, [dial]: picked });
  }

  return (
    <ListRow
      icon={icon}
      title={DIALS[dial].title}
      end={
        <>
          <span>{dialTitle(dial, look)}</span>
          <Icon icon={CaretDownIcon} />
        </>
      }
      onClick={() => void choose()}
    />
  );
}

export function LookDials({ dials, sample }: { dials: LookDial[]; sample: SettingsSample }) {
  return (
    <>
      <BrainIdentity sample={sample} line={lookName(sample.look)} />
      <List>
        {dials.map((dial) => (
          <DialRow key={dial} dial={dial} sample={sample} />
        ))}
      </List>
    </>
  );
}

function LookRows({ sample }: { sample: SettingsSample }) {
  const { look, setLook } = sample;
  const current = lookId(look);
  return (
    <List label={LOOK_WORDS.looks}>
      {LOOKS.map(({ id, name }) => {
        const choices = LOOK_CHOICES[id]!;
        const colour = { "--part-colour": lookColour(choices) } as CSSProperties;
        return (
          <ListRow
            key={id}
            title={
              <span className={styles.keyed}>
                <span className={styles.swatch} style={colour} />
                {name}
              </span>
            }
            end={id === current && <CheckIcon aria-label={copy.common.current} />}
            onClick={() => setLook({ ...choices, mark: look.mark, mode: look.mode })}
          />
        );
      })}
    </List>
  );
}

export function LookPage({ sample }: { sample: SettingsSample }) {
  const { look, name, setName } = sample;

  async function rename() {
    const typed = await oneFieldSheet(LOOK_WORDS.nameSheet, name);
    if (!typed) return;
    setName(typed);
    toast(LOOK_WORDS.named(typed));
  }

  return (
    <>
      <BrainIdentity sample={sample} line={lookName(look)} />
      <LookRows sample={sample} />
      <section>
        <SectionHeader title={LOOK_WORDS.change} />
        <List>
          <ListRow
            icon={TextTIcon}
            title={LOOK_WORDS.name}
            sub={name}
            chevron
            onClick={() => void rename()}
          />
          <OpenRow
            page="lookColours"
            icon={PaletteIcon}
            title={LOOK_WORDS.colours}
            sub={`${dialTitle("colour", look)} · ${dialTitle("grey", look)}`}
          />
          <OpenRow
            page="lookShapes"
            icon={ShapesIcon}
            title={LOOK_WORDS.shapes}
            sub={`${dialTitle("set", look)} · ${dialTitle("softness", look)}`}
          />
          <DialRow dial="font" icon={TextAaIcon} sample={sample} />
        </List>
      </section>
      <List>
        <ListRow
          icon={SparkleIcon}
          title={LOOK_WORDS.quiz}
          sub={LOOK_WORDS.quizHint}
          chevron
          onClick={() => toast(SETTINGS_WORDS.opensQuiz)}
        />
      </List>
    </>
  );
}
