import { describe, expect, it } from "vitest";
import { legacyRedirects, legacyRouteAnchors } from "@/config/legacy-routes";
import { componentDocs } from "@/data/component-docs";
import { componentRegistry } from "@/data/component-registry";
import { showroomAnchors, showroomGroups } from "@/data/showroom-sections";
import { showroomCommandItems } from "@/data/showroom-command-items";

describe("single-page showroom anchors", () => {
  it("are unique across groups and sections", () => {
    expect(new Set(showroomAnchors).size).toBe(showroomAnchors.length);
  });

  it("cover every old route with an anchor that exists", () => {
    for (const [route, anchor] of Object.entries(legacyRouteAnchors)) {
      expect(showroomAnchors, `${route} → #${anchor}`).toContain(anchor);
    }
  });

  it("send the owner's examples where he expects", () => {
    const destinations = Object.fromEntries(legacyRedirects().map((rule) => [rule.source, rule.destination]));
    expect(destinations["/buttons"]).toBe("/#buttons");
    expect(destinations["/atmosphere"]).toBe("/#atmosphere");
    expect(destinations["/components/:slug"]).toBe("/#doc-:slug");
  });

  it("list the exact /components/docs rule before the /components/:slug pattern", () => {
    const sources = legacyRedirects().map((rule) => rule.source);
    expect(sources.indexOf("/components/docs")).toBeLessThan(sources.indexOf("/components/:slug"));
  });

  it("give every registered component a section that exists", () => {
    for (const item of componentRegistry) {
      expect(showroomAnchors, item.id).toContain(item.sectionId);
    }
  });

  it("put the groups first in the palette, then every section, doc and example", () => {
    const sectionCount = showroomGroups.reduce((total, group) => total + group.sections.length, 0);
    expect(showroomCommandItems.slice(0, showroomGroups.length).map((item) => item.anchor)).toEqual(showroomGroups.map((group) => group.id));
    expect(showroomCommandItems).toHaveLength(showroomGroups.length + sectionCount + componentRegistry.length + componentDocs.length + 4);
    expect(new Set(showroomCommandItems.map((item) => item.id)).size).toBe(showroomCommandItems.length);
  });
});
