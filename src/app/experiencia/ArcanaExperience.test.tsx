import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ArcanaExperience } from "./ArcanaExperience";
import { DEMO_STORAGE_KEY } from "./demo-model";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("public synthetic Arcana MVP", () => {
  it("presents a clear demo disclosure with accessible missions", () => {
    render(<ArcanaExperience />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sua jornada começa");
    expect(screen.getByText(/Demonstração sem conta e sem banco de dados/)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Missões concluídas" })).toHaveAttribute("value", "0");
    expect(within(screen.getByRole("list", { name: "Missões da demonstração" })).getAllByRole("button")).toHaveLength(3);
  });

  it("completes and reopens a mission and updates gamified progress", () => {
    render(<ArcanaExperience />);
    const mission = screen.getByRole("button", { name: /Explorar um Grimório/ });
    fireEvent.click(mission);
    expect(mission).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("35 XP")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Missões concluídas" })).toHaveAttribute("value", "1");
    fireEvent.click(mission);
    expect(mission).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("0 XP")).toBeInTheDocument();
  });

  it("adds an accessible mission and can reset its local journey", () => {
    render(<ArcanaExperience />);
    fireEvent.change(screen.getByRole("textbox", { name: "Adicionar uma missão" }), {
      target: { value: " Rever   capítulo " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(screen.getByRole("button", { name: /Rever capítulo/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reiniciar demonstração" }));
    expect(screen.queryByRole("button", { name: /Rever capítulo/ })).not.toBeInTheDocument();
  });

  it("restores progress only from this browser's constrained storage", () => {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify({
      missions: [{ id: "review", title: "Leitura", done: true }],
      focusSessions: 2,
    }));
    render(<ArcanaExperience />);
    expect(screen.getByText("75 XP")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Leitura/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("runs and registers an interruptible focus session", () => {
    vi.useFakeTimers();
    render(<ArcanaExperience />);
    fireEvent.click(screen.getByRole("button", { name: "Começar foco" }));
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("timer")).toHaveTextContent("04:59");
    fireEvent.click(screen.getByRole("button", { name: "Pausar" }));
    fireEvent.click(screen.getByRole("button", { name: "Registrar esta sessão" }));
    expect(screen.getByText("20 XP")).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveTextContent("05:00");
  });

  it("keeps the selected duration and excludes paused time", () => {
    vi.useFakeTimers();
    render(<ArcanaExperience />);
    const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    click("15 min");
    expect(screen.getByRole("timer")).toHaveTextContent("15:00");
    click("Começar foco");
    act(() => vi.advanceTimersByTime(2500));
    click("Pausar");
    expect(screen.getByRole("button", { name: "25 min" })).toBeDisabled();
    act(() => vi.advanceTimersByTime(60000));
    click("Retomar foco");
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole("timer")).toHaveTextContent("14:57");
    click("Registrar esta sessão");
    expect(screen.getByRole("timer")).toHaveTextContent("15:00");
    click("Reiniciar demonstração");
    expect(screen.getByRole("timer")).toHaveTextContent("05:00");
  });

  it("catches up after a suspended tab and awards XP only on registration", () => {
    vi.useFakeTimers();
    render(<ArcanaExperience />);
    fireEvent.click(screen.getByRole("button", { name: "Começar foco" }));
    vi.setSystemTime(Date.now() + 301000);
    fireEvent(document, new Event("visibilitychange"));
    expect(screen.getByRole("timer")).toHaveTextContent("00:00");
    expect(screen.getByRole("status")).toHaveTextContent("Tempo concluído");
    expect(screen.getByText("0 XP")).toBeInTheDocument();
    const register = screen.getByRole("button", { name: "Registrar esta sessão" });
    fireEvent.click(register);
    expect(screen.getByText("20 XP")).toBeInTheDocument();
    expect(register).toBeDisabled();
  });

  it("keeps changes in memory when storage is readable but writes fail", () => {
    render(<ArcanaExperience />);
    const mission = screen.getByRole("button", { name: /Explorar um Grimório/ });
    vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
      throw new DOMException("Storage full", "QuotaExceededError");
    });
    fireEvent.click(mission);
    expect(mission).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(mission);
    expect(mission).toHaveAttribute("aria-pressed", "false");
    expect(window.localStorage.getItem(DEMO_STORAGE_KEY)).toBeTruthy();
  });
});
