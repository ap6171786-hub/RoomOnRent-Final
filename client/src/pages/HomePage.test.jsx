import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "../context/ToastContext";
import api from "../services/api";
import HomePage from "./HomePage";

vi.mock("../services/api", () => ({
  default: { get: vi.fn() },
  getErrorMessage: vi.fn(() => "API unavailable")
}));

describe("HomePage", () => {
  beforeEach(() => api.get.mockResolvedValue({ data: { rooms: [] } }));

  it("renders the room-finding hero and its core search controls", async () => {
    render(<MemoryRouter><ToastProvider><HomePage /></ToastProvider></MemoryRouter>);
    expect(await screen.findByRole("heading", { name: /find your perfect room/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/where do you want to live/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /find a room/i })).toBeInTheDocument();
  });
});
