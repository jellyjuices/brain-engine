import type { AddressAnswers } from "./go-online-address.tsx";
import { BRAIN } from "./pairing-data.ts";

export interface OnlinePlace {
  step: number;
  answers: AddressAnswers;
}

export const FIRST_ANSWERS: AddressAnswers = {
  account: BRAIN.account,
  domain: null,
  password: "",
  again: "",
};
