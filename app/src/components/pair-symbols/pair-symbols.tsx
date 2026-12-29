import { Icon } from "@/components/icon/icon.tsx";
import { copy } from "@/content/index.ts";
import type { PairSymbol } from "@shared/pairing/symbols.ts";
import { SYMBOL_ICONS } from "./symbol-icons.ts";
import styles from "./pair-symbols.module.css";

export function PairSymbols({ symbols }: { symbols: PairSymbol[] }) {
  return (
    <ol className={styles.symbols} aria-label={copy.pairing.symbols}>
      {symbols.map((symbol, place) => (
        <li key={`${place}-${symbol}`} className={styles.symbol}>
          <span className={styles.tile}>
            <Icon icon={SYMBOL_ICONS[symbol]} weight="fill" />
          </span>
          {copy.pairing.symbolNames[symbol]}
        </li>
      ))}
    </ol>
  );
}
