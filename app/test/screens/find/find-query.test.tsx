import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { useRoute } from "@/hooks/use-route.ts";
import { SCREENS } from "@/shell/screens.ts";
import { unlockTestVault } from "../../helpers.ts";

function Host() {
  const { Component } = SCREENS[useRoute().name];
  return <Component />;
}

beforeAll(unlockTestVault);

afterEach(cleanup);

describe("find query from route", () => {
  it("shows the search box with the query value", () => {
    history.replaceState(null, "", "/find?q=%23wood");
    render(<Host />);
    const box = screen.getByRole("searchbox");
    expect(box).toHaveValue("#wood");
  });
});
