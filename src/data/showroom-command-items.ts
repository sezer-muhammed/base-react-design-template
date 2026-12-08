import type { CommandItem } from "@/components/layout/component-command-palette";
import { componentDocs } from "@/data/component-docs";
import { componentRegistry } from "@/data/component-registry";
import { showroomGroups } from "@/data/showroom-sections";

const neutral = "var(--ds-gray-1000)";

const examples = [
  { slug: "dashboard", name: "Dashboard example", description: "Metrics, activity and a focused overview.", color: "var(--ds-blue-700)" },
  { slug: "admin", name: "Admin example", description: "Members, permissions, bulk actions and audit context.", color: "var(--ds-green-700)" },
  { slug: "realtime", name: "Realtime example", description: "Connection state, stream health and incoming events.", color: "var(--ds-teal-700)" },
  { slug: "workflows", name: "Workflow example", description: "Jobs, triggers, retries and execution detail.", color: "var(--ds-amber-700)" },
] as const;

/**
 * Everything the Ctrl/Cmd K palette can jump to on the showroom page, in the order it lists them with an
 * empty query: the groups first, then sections, registered components, component docs and examples.
 */
export const showroomCommandItems: CommandItem[] = [
  ...showroomGroups.map((group) => ({
    anchor: group.id,
    color: neutral,
    description: group.summary,
    group: "Sections",
    id: `G-${group.number}`,
    name: group.label,
  })),
  ...showroomGroups.flatMap((group) =>
    group.sections.map((section) => ({
      aliases: [section.title],
      anchor: section.id,
      color: neutral,
      description: section.summary,
      group: group.label,
      id: section.componentId,
      name: section.label,
    })),
  ),
  ...componentRegistry.map((item) => ({
    aliases: "aliases" in item ? item.aliases : undefined,
    anchor: item.anchor,
    color: item.color,
    description: item.description,
    fallbackId: item.sectionId,
    group: item.section,
    id: item.id,
    name: item.name,
  })),
  ...componentDocs.map((doc) => ({
    aliases: [doc.slug, "docs", "props", "api"],
    anchor: `doc-${doc.slug}`,
    color: doc.color,
    description: doc.description,
    fallbackId: "reference",
    group: "Component reference",
    id: `DOC-${doc.slug.toUpperCase()}`,
    name: doc.name,
  })),
  ...examples.map((example) => ({
    aliases: ["example", "screen", "template"],
    anchor: `example-${example.slug}`,
    color: example.color,
    description: example.description,
    fallbackId: "examples",
    group: "Examples",
    id: `EX-${example.slug.toUpperCase()}`,
    name: example.name,
  })),
];
