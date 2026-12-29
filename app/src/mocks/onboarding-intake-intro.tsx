import { IntakeIntro, type IntakeIntroProps } from "@/screens/setup/intake/intake-intro.tsx";
import { BRAIN } from "./pairing-data.ts";

export function OnboardingIntakeIntro(props: Omit<IntakeIntroProps, "name">) {
  return <IntakeIntro name={BRAIN.name} {...props} />;
}
