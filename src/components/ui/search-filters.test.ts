import { describe, expect, it } from "vitest";
import { filterCommandItems } from "./command-menu";
import { filterSearchItems } from "./search-input";

const runs = [
  { id: "1", label: "resnet-50 baseline", description: "Healthy" },
  { id: "2", label: "vit-b16 sweep", description: "Running" },
  { id: "3", label: "clip-distill vit eval", description: "Queued" },
  { id: "4", label: "vit-l14 fp16", description: "Watch" },
];

describe("filterSearchItems", () => {
  it("lists nothing for an empty query (the hint shows instead)", () => {
    expect(filterSearchItems(runs, "  ")).toEqual([]);
  });

  it("matches label or description, ignoring case, labels that start with the query first", () => {
    expect(filterSearchItems(runs, "VIT").map((r) => r.id)).toEqual(["2", "4", "3"]);
    expect(filterSearchItems(runs, "queued").map((r) => r.id)).toEqual(["3"]);
  });
});

describe("filterCommandItems", () => {
  const commands = [
    { id: "a", title: "Open Push Inbox", description: "Inspect signed webhook intake events.", group: "Runtime" },
    { id: "b", title: "Watch Event Stream", description: "Open realtime stream diagnostics.", group: "Realtime" },
    { id: "c", title: "Review Pull Jobs", description: "Cursor sync jobs.", group: "Jobs", aliases: ["cron"] },
  ];

  it("keeps every item, in order, for an empty query", () => {
    expect(filterCommandItems(commands, "").map((c) => c.id)).toEqual(["a", "b", "c"]);
  });

  it("needs every word somewhere in the item and puts title-prefix matches first", () => {
    expect(filterCommandItems(commands, "open").map((c) => c.id)).toEqual(["a", "b"]);
    expect(filterCommandItems(commands, "stream open").map((c) => c.id)).toEqual(["b"]);
  });

  it("searches aliases and groups", () => {
    expect(filterCommandItems(commands, "cron").map((c) => c.id)).toEqual(["c"]);
    expect(filterCommandItems(commands, "realtime").map((c) => c.id)).toEqual(["b"]);
  });
});
