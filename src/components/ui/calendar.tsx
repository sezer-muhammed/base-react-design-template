"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { isSettled, stepSpring } from "@/lib/snap-physics";

export type DateRange = { start: Date | null; end: Date | null };

export type CalendarEvent = { color?: string; time: string; title: string };

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function sameDay(a: Date | null | undefined, b: Date | null | undefined) {
  return Boolean(
    a && b &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate(),
  );
}
function isBefore(a: Date, b: Date) {
  return startOfDay(a).getTime() < startOfDay(b).getTime();
}
function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}
function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
function dayDiff(a: Date, b: Date) {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 864e5);
}
function longLabel(d: Date) {
  return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
function shortLabel(d: Date) {
  return `${DAY_NAMES[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type CalendarProps = {
  /** `week` only: what is on a day, listed under the strip. */
  agenda?: (date: Date) => readonly CalendarEvent[];
  className?: string;
  maxDate?: Date;
  minDate?: Date;
  mode?: "single" | "range";
  onChange?: (date: Date) => void;
  onRangeChange?: (range: DateRange) => void;
  range?: DateRange;
  /** Which day counts as today (defaults to now); handy for demos and tests. */
  today?: Date;
  value?: Date | null;
  /**
   * `month` (default): a month grid. Chosen days are ink circles; in `range` mode the days between the two ends
   * sit on a rail of soft light, and a line under the grid says the range in words ("Thu 10 – Wed 16 Dec · 6
   * nights"). `week`: a strip of days you scroll sideways, the chosen day springs to the middle and its agenda
   * is listed below (single dates only).
   */
  variant?: "month" | "week";
};

export function Calendar(props: CalendarProps) {
  return props.variant === "week" ? <WeekCalendar {...props} /> : <MonthCalendar {...props} />;
}

function NavButton({ dir, label, onClick }: { dir: -1 | 1; label: string; onClick: () => void }) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button aria-label={label} className="srt-cal-nav" onClick={onClick} type="button">
      <Icon aria-hidden="true" className="h-4 w-4" />
    </button>
  );
}

function MonthCalendar({
  className,
  maxDate,
  minDate,
  mode = "single",
  onChange,
  onRangeChange,
  range,
  today: todayProp,
  value,
}: CalendarProps) {
  const anchor = value ?? range?.start ?? todayProp ?? new Date();
  const [view, setView] = useState(() => new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  const [focusDate, setFocusDate] = useState<Date>(() => startOfDay(anchor));
  const moveFocus = useRef(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const today = todayProp ?? new Date();

  const firstDow = view.getDay();
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstDow; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(view.getFullYear(), view.getMonth(), d));
  while (cells.length % 7 !== 0) cells.push(null);

  const isDisabled = (d: Date) => Boolean((minDate && isBefore(d, minDate)) || (maxDate && isBefore(maxDate, d)));
  const start = range?.start ?? null;
  const end = range?.end ?? null;
  const isEnd = (d: Date) => (mode === "single" ? sameDay(d, value) : sameDay(d, start) || sameDay(d, end));
  const inRange = (d: Date) => mode === "range" && Boolean(start && end) && !isBefore(d, start as Date) && !isBefore(end as Date, d);
  const focusInView = focusDate.getMonth() === view.getMonth() && focusDate.getFullYear() === view.getFullYear();
  const tabDate = focusInView ? focusDate : new Date(view.getFullYear(), view.getMonth(), 1);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focusDate.getDate()}"]`)?.focus();
  }, [focusDate, view]);

  function pick(d: Date) {
    if (isDisabled(d)) return;
    setFocusDate(d);
    if (mode === "single") {
      onChange?.(d);
      return;
    }
    if (!start || (start && end)) onRangeChange?.({ start: d, end: null });
    else if (isBefore(d, start)) onRangeChange?.({ start: d, end: start });
    else onRangeChange?.({ start, end: d });
  }

  function onGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = { ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7 };
    let next: Date | null = null;
    if (event.key in steps) next = addDays(tabDate, steps[event.key]);
    else if (event.key === "Home") next = addDays(tabDate, -tabDate.getDay());
    else if (event.key === "End") next = addDays(tabDate, 6 - tabDate.getDay());
    else if (event.key === "PageUp" || event.key === "PageDown") {
      const shifted = addMonths(tabDate, event.key === "PageUp" ? -1 : 1);
      next = new Date(shifted.getFullYear(), shifted.getMonth(), Math.min(tabDate.getDate(), new Date(shifted.getFullYear(), shifted.getMonth() + 1, 0).getDate()));
    }
    if (!next) return;
    event.preventDefault();
    moveFocus.current = true;
    setFocusDate(next);
    if (next.getMonth() !== view.getMonth() || next.getFullYear() !== view.getFullYear()) setView(new Date(next.getFullYear(), next.getMonth(), 1));
  }

  const summary =
    mode !== "range"
      ? null
      : start && end
        ? { lead: `${shortLabel(start)} – ${shortLabel(end)}`, rest: `${dayDiff(start, end)} night${dayDiff(start, end) === 1 ? "" : "s"}` }
        : start
          ? { lead: `From ${shortLabel(start)}`, rest: "pick an end date" }
          : { lead: "", rest: "Pick a start date" };

  return (
    <div className={cn("srt-cal w-[252px] select-none", className)}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span aria-live="polite" className="pl-1 text-[13.5px] font-semibold text-[var(--ds-gray-1000)]">
          {MONTHS[view.getMonth()]} {view.getFullYear()}
        </span>
        <span className="flex items-center gap-0.5">
          {mode === "range" && start ? (
            <button className="srt-cal-clear" onClick={() => onRangeChange?.({ end: null, start: null })} type="button">
              Clear
            </button>
          ) : null}
          <NavButton dir={-1} label="Previous month" onClick={() => setView(addMonths(view, -1))} />
          <NavButton dir={1} label="Next month" onClick={() => setView(addMonths(view, 1))} />
        </span>
      </div>

      <div aria-hidden="true" className="grid grid-cols-7">
        {WEEKDAYS.map((w) => (
          <span className="pb-1 text-center text-[11.5px] text-[var(--ds-gray-900)]" key={w}>
            {w}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1" onKeyDown={onGridKeyDown} ref={gridRef}>
        {cells.map((d, i) => {
          if (!d) return <span aria-hidden="true" className="h-8" key={`empty-${i}`} />;
          const col = i % 7;
          const chosen = isEnd(d);
          const lit = inRange(d);
          const first = lit && sameDay(d, start);
          const last = lit && sameDay(d, end);
          const disabled = isDisabled(d);
          const isToday = sameDay(d, today);
          const role = mode === "range" ? (sameDay(d, start) ? ", start" : sameDay(d, end) ? ", end" : lit ? ", in range" : "") : "";
          return (
            <button
              aria-current={isToday ? "date" : undefined}
              aria-label={`${longLabel(d)}${isToday ? ", today" : ""}${role}`}
              aria-pressed={chosen}
              className="srt-cal-day"
              data-col={col === 0 ? "first" : col === 6 ? "last" : undefined}
              data-day={d.getDate()}
              data-end={chosen || undefined}
              data-in={lit || undefined}
              data-range-end={last || undefined}
              data-range-start={first || undefined}
              data-today={isToday || undefined}
              disabled={disabled}
              key={d.toISOString()}
              onClick={() => pick(d)}
              tabIndex={sameDay(d, tabDate) ? 0 : -1}
              type="button"
            >
              <span>{d.getDate()}</span>
            </button>
          );
        })}
      </div>

      {summary ? (
        <p aria-live="polite" className="srt-cal-summary">
          {summary.lead ? <span className="font-medium text-[var(--ds-gray-1000)]">{summary.lead}</span> : null}
          {summary.lead ? " · " : null}
          {summary.rest}
        </p>
      ) : null}
    </div>
  );
}

function WeekCalendar({ agenda, className, maxDate, minDate, onChange, today: todayProp, value }: CalendarProps) {
  const today = todayProp ?? new Date();
  const [selected, setSelected] = useState(() => startOfDay(value ?? today));
  const stripRef = useRef<HTMLDivElement>(null);
  const spring = useRef({ frame: 0, last: 0, state: { v: 0, x: 0 }, target: 0 });
  const moveFocus = useRef(false);
  const firstPaint = useRef(true);

  const shown = value ? startOfDay(value) : selected;
  const days = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
  const month = Array.from({ length: days }, (_, i) => new Date(shown.getFullYear(), shown.getMonth(), i + 1));
  const isDisabled = (d: Date) => Boolean((minDate && isBefore(d, minDate)) || (maxDate && isBefore(maxDate, d)));

  function choose(d: Date, focus = false) {
    if (isDisabled(d)) return;
    moveFocus.current = focus;
    setSelected(d);
    onChange?.(d);
  }

  // Spring the chosen day to the middle of the strip (jump on the first paint and under reduced motion).
  useLayoutEffect(() => {
    const strip = stripRef.current;
    const day = strip?.querySelector<HTMLElement>(`[data-day="${shown.getDate()}"]`);
    if (!strip || !day) return;
    if (moveFocus.current) {
      moveFocus.current = false;
      day.focus({ preventScroll: true });
    }
    const target = Math.max(0, Math.min(strip.scrollWidth - strip.clientWidth, day.offsetLeft - (strip.clientWidth - day.offsetWidth) / 2));
    const s = spring.current;
    cancelAnimationFrame(s.frame);
    if (firstPaint.current || reducedMotion()) {
      firstPaint.current = false;
      strip.scrollLeft = target;
      return;
    }
    s.state = { v: 0, x: strip.scrollLeft };
    s.target = target;
    s.last = 0;
    const tick = (now: number) => {
      const dt = s.last ? Math.min(0.064, (now - s.last) / 1000) : 1 / 60;
      s.last = now;
      s.state = stepSpring(s.state, s.target, dt);
      strip.scrollLeft = s.state.x;
      s.frame = isSettled(s.state, s.target, 0.5) ? 0 : requestAnimationFrame(tick);
    };
    s.frame = requestAnimationFrame(tick);
  }, [shown.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => cancelAnimationFrame(spring.current.frame), []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = { ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1 };
    let next: Date | null = null;
    if (event.key in steps) next = addDays(shown, steps[event.key]);
    else if (event.key === "Home") next = month[0];
    else if (event.key === "End") next = month[month.length - 1];
    if (!next) return;
    event.preventDefault();
    choose(next, true);
  }

  const events = agenda?.(shown) ?? [];
  const diff = dayDiff(today, shown);
  const when = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff === -1 ? "Yesterday" : "";

  return (
    <div className={cn("srt-cal srt-week w-[280px] max-w-full", className)}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="pl-1 text-[13.5px] font-semibold text-[var(--ds-gray-1000)]">
          {MONTHS[shown.getMonth()]} {shown.getFullYear()}
        </span>
        <span className="flex items-center gap-0.5">
          <NavButton dir={-1} label="Previous week" onClick={() => choose(addDays(shown, -7))} />
          <NavButton dir={1} label="Next week" onClick={() => choose(addDays(shown, 7))} />
        </span>
      </div>
      <div aria-label="Day" className="srt-week-strip" onKeyDown={onKeyDown} ref={stripRef} role="radiogroup">
        {month.map((d) => {
          const on = sameDay(d, shown);
          const isToday = sameDay(d, today);
          return (
            <button
              aria-checked={on}
              aria-label={`${longLabel(d)}${isToday ? ", today" : ""}`}
              className="srt-week-day"
              data-day={d.getDate()}
              data-today={isToday || undefined}
              disabled={isDisabled(d)}
              key={d.getDate()}
              onClick={() => choose(d)}
              role="radio"
              tabIndex={on ? 0 : -1}
              type="button"
            >
              <span className="text-[11px] text-[var(--ds-gray-900)]">{DAY_NAMES[d.getDay()].slice(0, 3)}</span>
              <span className="text-[14px] font-medium tabular-nums">{d.getDate()}</span>
              <span aria-hidden="true" className="srt-week-dot" />
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="srt-week-agenda">
        <p className="text-[12.5px]">
          <b className="font-semibold text-[var(--ds-gray-1000)]">
            {DAY_NAMES[shown.getDay()]}, {shown.getDate()} {MONTHS[shown.getMonth()].slice(0, 3)}
          </b>
          {when ? <span className="text-[var(--ds-gray-900)]"> · {when}</span> : null}
        </p>
        {events.length ? (
          <ul className="grid gap-1">
            {events.map((event) => (
              <li className="flex items-center gap-2 text-[12.5px]" key={`${event.time}-${event.title}`}>
                <span aria-hidden="true" className="srt-tip-anchor h-[7px] w-[7px] shrink-0 rounded-full" style={{ "--c": event.color ?? "var(--ds-gray-700)" } as CSSProperties} />
                <span className="tabular-nums text-[var(--ds-gray-900)]">{event.time}</span>
                <span className="text-[var(--ds-gray-1000)]">{event.title}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[12.5px] text-[var(--ds-gray-900)]">Nothing scheduled</p>
        )}
      </div>
    </div>
  );
}
