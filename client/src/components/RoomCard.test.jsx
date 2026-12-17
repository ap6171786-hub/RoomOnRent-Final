import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import RoomCard from "./RoomCard";

const room = {
  _id: "room-1",
  title: "Sunny room near the park",
  roomType: "Private room",
  rent: 18000,
  furnishing: "Semi-furnished",
  location: { city: "Pune", locality: "Koregaon Park" },
  images: []
};

describe("RoomCard", () => {
  it("shows a real listing's title, neighbourhood, room type, and monthly rent", () => {
    render(<MemoryRouter><RoomCard room={room} /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "Sunny room near the park", exact: true })).toBeInTheDocument();
    expect(screen.getByText("Koregaon Park, Pune")).toBeInTheDocument();
    expect(screen.getByText("Private room")).toBeInTheDocument();
    expect(screen.getByText(/18,000/)).toBeInTheDocument();
  });
});
