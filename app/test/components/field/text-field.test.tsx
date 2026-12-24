import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { TextField } from "@/components/field/text-field.tsx";

afterEach(cleanup);

const cases = [
  { name: "a secret field hides what the owner types", secret: true, type: "password" },
  { name: "a plain field shows what the owner types", secret: undefined, type: "text" },
];

it.each(cases)("$name", ({ secret, type }) => {
  render(<TextField label="Reading app key" value="" secret={secret} onChange={() => {}} />);
  expect(screen.getByLabelText("Reading app key")).toHaveAttribute("type", type);
});
