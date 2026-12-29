import { IntakeDone, type IntakeDoneProps } from "@/screens/setup/intake/intake-done.tsx";
import { BRAIN } from "./pairing-data.ts";

export function OnboardingIntakeDone(props: Omit<IntakeDoneProps, "name">) {
  return <IntakeDone name={BRAIN.name} {...props} />;
}
