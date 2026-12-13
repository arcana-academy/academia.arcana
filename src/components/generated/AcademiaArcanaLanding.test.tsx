import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { AcademiaArcanaLanding } from "./AcademiaArcanaLanding";

afterEach(() => vi.unstubAllGlobals());

it("links to the demo, restores focus on Escape and closes on desktop", () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal("matchMedia", () => media);
  render(<AcademiaArcanaLanding />);
  const button = screen.getByRole("button", { name: "Abrir menu" });
  fireEvent.click(button);
  const menu = screen.getByRole("navigation", { name: "Menu móvel" });
  expect(button).toHaveAttribute("aria-controls", menu.id);
  const demo = within(menu).getByRole("link", { name: "Experimentar agora" });
  expect(demo).toHaveAttribute("href", "/experiencia");
  demo.focus();
  fireEvent.keyDown(demo, { key: "Escape" });
  expect(button).toHaveFocus();
  expect(button).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(button);
  media.matches = false;
  act(() => { media.dispatchEvent(new Event("change")); });
  expect(button).toHaveAttribute("aria-expanded", "false");
});
