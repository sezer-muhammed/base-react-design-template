"use client";

import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { jumpTo } from "@/lib/in-page-navigation";
import { ChartDot, ChartFoot, NumbersTable, formatCount, formatShare, motionState, useFirstView, useReducedMotion } from "./chart-kit";

/**
 * Named examples, grouped: a count becomes faces. An index on top splits the whole into groups (a bar the
 * width of each group and a list that jumps to it); below, one row per group with its count and a few named
 * items as picture cards. On phones the cards of a row slide sideways inside the row.
 *
 * The picture carries no colour cue; the group's colour sits on a small light dot beside its short code.
 */

export type MediaImage = {
  src: string;
  width: number;
  height: number;
  /** CSS object-position for the crop: "50% 30%". */
  position?: string;
};

export type MediaItem = {
  title: string;
  href?: string;
  subtitle?: string;
  /** Scientific names and titles of works read in italics. */
  subtitleItalic?: boolean;
  /** Leave it out for a neutral tile with the item's initials. */
  image?: MediaImage;
  credit?: { text: string; href?: string; licence?: string };
};

export type MediaGroup = {
  /** A stable key, used in the group's anchor id. */
  key: string;
  label: string;
  /** Shown on the picture: "CR". */
  code?: string;
  color?: string;
  /** How many items the group holds in all (the cards are a few of them). */
  count: number;
  /** One sentence under the count: "species, 1.8% of the assessed". */
  description?: ReactNode;
  href?: string;
  hrefLabel?: string;
  items: readonly MediaItem[];
};

const initials = (title: string) =>
  title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toLocaleUpperCase();

/** Fade a picture in once it has loaded (also when it came from the cache before React looked). */
const markLoaded = (img: HTMLImageElement | null) => {
  if (img?.complete && img.naturalWidth) img.dataset.loaded = "";
};

export function MediaGroups({
  className,
  groups,
  id,
  intro,
  label,
  note,
  unitLabel = "items",
}: {
  className?: string;
  groups: readonly MediaGroup[];
  /** A prefix for the group anchors (`${id}-${group.key}`); unique on the page. */
  id: string;
  /** The headline beside the index: a sentence that says what the faces stand for. */
  intro?: ReactNode;
  /** What the groups split, for screen readers and the table: "Threatened species by status". */
  label: string;
  /** Where the numbers come from, for the line under the chart. */
  note?: ReactNode;
  unitLabel?: string;
}) {
  const reduced = useReducedMotion();
  const total = groups.reduce((s, g) => s + g.count, 0);
  const anchor = (g: MediaGroup) => `${id}-${g.key}`;
  const go = (event: MouseEvent<HTMLAnchorElement>, target: string) => {
    event.preventDefault();
    void jumpTo(target, { history: "replace" });
  };

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <div className="grid items-end gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0">{intro}</div>
        <nav aria-label={label} className="grid gap-2.5">
          <div
            aria-label={groups.map((g) => `${g.label} ${formatCount(g.count)}`).join(", ")}
            className="flex h-3 gap-0.5 overflow-hidden rounded-full"
            role="img"
          >
            {groups.map((g) => (
              <i className="block h-full" key={g.key} style={{ background: g.color ?? "var(--ds-gray-600)", flex: `${g.count} 1 0` }} />
            ))}
          </div>
          <ol className="grid gap-0.5">
            {groups.map((g) => (
              <li key={g.key}>
                <a
                  className="-mx-2 grid grid-cols-[auto_1fr_auto_3.6em] items-center gap-2.5 rounded-[7px] px-2 py-1.5 text-[14px] text-[var(--ds-gray-900)] outline-none hover:bg-[var(--ds-gray-alpha-100)] hover:text-[var(--ds-gray-1000)] focus-visible:shadow-[var(--ds-focus-ring)]"
                  href={`#${anchor(g)}`}
                  onClick={(e) => go(e, anchor(g))}
                >
                  <ChartDot color={g.color} />
                  <span>{g.label}</span>
                  <b className="font-semibold tabular-nums text-[var(--ds-gray-1000)]">{formatCount(g.count)}</b>
                  <span className="text-right text-[12px] tabular-nums">{formatShare(g.count, total)}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      {groups.map((g) => (
        <MediaRow anchorId={anchor(g)} group={g} key={g.key} reduced={reduced} />
      ))}

      <ChartFoot note={note}>
        <NumbersTable
          caption={label}
          columns={["Group", unitLabel[0].toUpperCase() + unitLabel.slice(1), "Share", "Shown here"]}
          rows={[
            ...groups.map((g) => [g.label, formatCount(g.count), formatShare(g.count, total), g.items.map((item) => item.title).join(", ")]),
            ["All", formatCount(total), "100%", ""],
          ]}
        />
      </ChartFoot>
    </div>
  );
}

function MediaRow({ anchorId, group: g, reduced }: { anchorId: string; group: MediaGroup; reduced: boolean }) {
  const [ref, seen] = useFirstView<HTMLElement>(0.15);
  return (
    <section
      aria-labelledby={`${anchorId}-h`}
      className="grid scroll-mt-[var(--showroom-scroll-mt,16px)] gap-x-8 gap-y-4 border-t border-[var(--ds-gray-alpha-300)] pt-5 md:grid-cols-[minmax(160px,210px)_minmax(0,1fr)]"
      data-chart-motion={motionState(seen, reduced)}
      id={anchorId}
      ref={ref}
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 md:flex-col md:flex-nowrap md:items-start">
        <h4 className="inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--ds-gray-1000)]" id={`${anchorId}-h`}>
          <ChartDot color={g.color} size={10} />
          {g.label}
        </h4>
        <span className="text-[30px] font-bold leading-none tracking-[-0.03em] tabular-nums text-[var(--ds-gray-1000)] md:text-[36px]">{formatCount(g.count)}</span>
        {g.description ? <p className="basis-full text-[13px] md:basis-auto leading-5 text-[var(--ds-gray-900)]">{g.description}</p> : null}
        {g.href ? (
          <a className="mt-1 text-[13px] font-medium text-[var(--ds-gray-1000)] underline decoration-[var(--ds-gray-alpha-500)] underline-offset-[3px] hover:decoration-current" href={g.href}>
            {g.hrefLabel ?? `See all ${formatCount(g.count)}`}
          </a>
        ) : null}
      </div>
      {/* Phones: the row scrolls sideways inside itself, never the page. */}
      <ul className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1.5 [scrollbar-width:thin] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
        {g.items.map((item, i) => (
          <li
            className="flex w-[74%] shrink-0 snap-start flex-col overflow-hidden rounded-[8px] border border-[var(--ds-gray-alpha-300)] bg-[var(--ds-background-100)] sm:w-auto"
            data-enter=""
            key={item.title}
            style={{ "--d": `${80 + i * 120}ms` } as CSSProperties}
          >
            <MediaPicture group={g} item={item} />
            <div className="grid gap-0.5 px-3 pb-3 pt-2.5">
              {item.href ? (
                <a className="text-[15px] font-semibold text-[var(--ds-gray-1000)] hover:underline hover:underline-offset-[3px]" href={item.href}>{item.title}</a>
              ) : (
                <span className="text-[15px] font-semibold text-[var(--ds-gray-1000)]">{item.title}</span>
              )}
              {item.subtitle ? <span className={cn("text-[13px] text-[var(--ds-gray-900)]", item.subtitleItalic && "italic")}>{item.subtitle}</span> : null}
              {item.credit ? (
                <span className="mt-1.5 text-[12px] leading-4 text-[var(--ds-gray-900)]">
                  Photo:{" "}
                  {item.credit.href ? (
                    <a className="underline decoration-[var(--ds-gray-alpha-500)] underline-offset-2 hover:decoration-current" href={item.credit.href}>{item.credit.text}</a>
                  ) : (
                    item.credit.text
                  )}
                  {item.credit.licence ? `, ${item.credit.licence}` : null}
                </span>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MediaPicture({ group: g, item }: { group: MediaGroup; item: MediaItem }) {
  const pill = (
    <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--ds-gray-alpha-300)] bg-[hsla(var(--ds-background-100-value),0.86)] py-1 pl-2 pr-2.5 text-[12px] font-semibold text-[var(--ds-gray-1000)] shadow-[0_6px_16px_-10px_rgb(0_0_0_/_0.5)] backdrop-blur-[10px] backdrop-saturate-150">
      <ChartDot color={g.color} />
      {g.code ?? g.label}
    </span>
  );
  const inner = item.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      className="size-full object-cover opacity-0 transition-[opacity,scale] duration-700 ease-out data-[loaded]:opacity-100 group-hover/pic:scale-[1.03] motion-reduce:transition-none"
      decoding="async"
      height={item.image.height}
      loading="lazy"
      onError={(e) => e.currentTarget.remove()}
      onLoad={(e) => (e.currentTarget.dataset.loaded = "")}
      ref={markLoaded}
      src={item.image.src}
      style={{ objectPosition: item.image.position ?? "50% 50%" }}
      width={item.image.width}
    />
  ) : (
    <span
      aria-hidden="true"
      className="grid size-full place-items-center text-[30px] font-semibold tracking-[-0.02em] text-[var(--ds-gray-900)]"
      style={{ background: `radial-gradient(70% 80% at 30% 25%, color-mix(in srgb, ${g.color ?? "var(--ds-gray-600)"} 22%, transparent), transparent 70%), var(--ds-gray-alpha-100)` }}
    >
      {initials(item.title)}
    </span>
  );
  // A picture gets a near-square frame; a tile of initials needs less height.
  const frame = cn("group/pic relative block overflow-hidden bg-[var(--ds-gray-alpha-100)]", item.image ? "aspect-[4/3.4]" : "aspect-[16/9]");
  return item.href ? (
    <a aria-hidden="true" className={frame} href={item.href} tabIndex={-1}>
      {inner}
      {pill}
    </a>
  ) : (
    <div className={frame}>
      {inner}
      {pill}
    </div>
  );
}
