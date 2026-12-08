import type { CSSProperties, ReactNode } from "react";
import { StateDrop } from "@/components/ui/ferro-drop";
import { StateDots } from "@/components/ui/state-dots";
import { cn } from "@/lib/cn";
import styles from "./state-panel.module.css";

export type StateKind = "empty" | "loading" | "error";

/**
 * How a state panel looks. One switch, so another look is one more case:
 * - "panel" (default): a frosted panel; a dot of light says the state, and while loading a slow line of light
 *   slides back and forth instead of a spinner.
 * - "skeleton": the shape of the coming content stays in place and breathes while loading; when empty or
 *   failed it fades back to make room for the message.
 * - "dots": eight dots drift when empty, gather into a turning ring while loading and scatter on an error.
 * - "ferro": one ferrofluid drop that breathes when empty, gathers while loading and splits on an error.
 */
export type StateLook = "panel" | "skeleton" | "dots" | "ferro";

/** The hue of each state's light: neutral when empty, blue while loading, red on an error. */
export const stateColors: Record<StateKind, string> = {
  empty: "var(--ds-gray-700)",
  error: "var(--ds-red-700)",
  loading: "var(--ds-blue-700)",
};

export type StatePanelProps = {
  /** A button for the way out ("Clear search", "Try again"). */
  action?: ReactNode;
  body: ReactNode;
  className?: string;
  /** Overrides the state's light. */
  color?: string;
  /** Extra things in the panel's top-right corner (a menu, an ID). */
  corner?: ReactNode;
  look?: StateLook;
  /** Panel and skeleton looks: the minimum height, so switching states does not move the page. */
  minHeight?: number;
  state: StateKind;
  title: ReactNode;
};

export function StatePanel({ action, body, className, color, corner, look = "panel", minHeight = 156, state, title }: StatePanelProps) {
  const light = color ?? stateColors[state];
  const loading = state === "loading";
  // Loading is announced politely once; an error or an empty result is read with the content that follows.
  const live = loading ? { "aria-busy": true, role: "status" as const } : {};

  const message = (
    <div className="grid max-w-[260px] justify-items-center gap-1 text-center">
      <h3 className="m-0 text-[14px] font-semibold tracking-[-0.01em] text-[var(--ds-gray-1000)]">{title}</h3>
      <p className="m-0 text-[12.5px] leading-[1.45] text-[var(--ds-gray-900)]">{body}</p>
      {action ? <div className="mt-2 flex justify-center">{action}</div> : null}
    </div>
  );

  const frame = (children: ReactNode, frosted = true) => (
    <div
      {...live}
      className={cn(
        "relative grid w-full place-items-center rounded-[14px] px-3.5 py-4",
        frosted && "frost border border-[var(--ds-gray-alpha-300)] shadow-[inset_0_1px_0_var(--rim-light),0_1px_2px_rgb(0_0_0_/_0.04)]",
        className,
      )}
      style={{ "--c": light, minHeight } as CSSProperties}
    >
      {corner ? <div className="absolute right-2.5 top-2.5 flex items-center gap-2">{corner}</div> : null}
      {children}
    </div>
  );

  if (look === "skeleton") {
    return frame(
      <div className="grid w-full content-center gap-3">
        <div aria-hidden="true" className={cn(styles.skeleton, loading ? styles.breathing : styles.resting)}>
          {[0, 1, 2].map((k) => (
            <div key={k} style={{ "--k": k } as CSSProperties}>
              <i className={styles.bar} />
              <i className={styles.bar} />
              <i className={styles.bar} />
            </div>
          ))}
        </div>
        {loading ? (
          <p className="m-0 flex items-center justify-center gap-2 text-[12.5px] text-[var(--ds-gray-1000)]">
            <span aria-hidden="true" className="light-dot" />
            {title}
          </p>
        ) : (
          <div className="grid justify-items-center">
            <p className="m-0 mb-0.5 flex items-center gap-2 text-[14px] font-semibold text-[var(--ds-gray-1000)]">
              <span aria-hidden="true" className="light-dot" />
              {title}
            </p>
            <p className="m-0 max-w-[260px] text-center text-[12.5px] leading-[1.45] text-[var(--ds-gray-900)]">{body}</p>
            {action ? <div className="mt-2 flex justify-center">{action}</div> : null}
          </div>
        )}
      </div>,
    );
  }

  if (look === "ferro") {
    // One ferrofluid drop: it breathes when empty, gathers while loading and splits on an error (ferro-drop.tsx).
    return frame(
      <div className="grid content-center justify-items-center gap-2">
        <StateDrop state={state} />
        {message}
      </div>,
      false,
    );
  }

  if (look === "dots") {
    return frame(
      <div className="grid content-center justify-items-center gap-2">
        <StateDots errorColor={color ?? stateColors.error} loadingColor={color ?? stateColors.loading} state={state} />
        {message}
      </div>,
      false,
    );
  }

  return frame(
    <div className="grid justify-items-center">
      {loading ? (
        <span aria-hidden="true" className={styles.line} />
      ) : (
        <span aria-hidden="true" className="light-dot mb-1.5 !h-[9px] !w-[9px]" />
      )}
      {message}
    </div>,
  );
}
