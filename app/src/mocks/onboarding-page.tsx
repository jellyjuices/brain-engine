import { SetupPage, type SetupPageProps } from "@/screens/setup/setup-page.tsx";

export type OnboardingPageProps = Omit<SetupPageProps, "step">;

export function OnboardingPage(props: OnboardingPageProps) {
  return <SetupPage step="" {...props} />;
}
