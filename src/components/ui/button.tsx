import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Ink buttons with a springy press: the primary is ink with a soft inner rim of light, the secondary a plain
 * surface with a hairline edge. Pressing sinks the button quickly; letting go springs it back (`.srt-btn` in
 * srt-controls.css, still under reduced motion).
 */
export const buttonVariants = cva(
  "srt-btn inline-flex shrink-0 items-center justify-center gap-2 border font-medium leading-none outline-none focus-visible:shadow-[var(--ds-focus-ring)] disabled:pointer-events-none disabled:opacity-50",
  {
    defaultVariants: {
      size: "md",
      variant: "secondary",
    },
    variants: {
      size: {
        md: "h-9 rounded-[10px] px-4 text-[13px]",
        sm: "h-8 rounded-[9px] px-3 text-[12px]",
      },
      variant: {
        ghost:
          "border-transparent bg-transparent text-[var(--ds-gray-900)] hover:bg-[var(--ds-gray-100)] hover:text-[var(--ds-gray-1000)]",
        primary: "srt-btn-ink border-transparent bg-[var(--ds-gray-1000)] text-[var(--ds-background-100)]",
        secondary:
          "srt-btn-plain border-[var(--ds-gray-alpha-500)] bg-[var(--ds-background-100)] text-[var(--ds-gray-1000)] hover:bg-[var(--ds-gray-100)]",
      },
    },
  },
);

type ButtonVariantProps = VariantProps<typeof buttonVariants>;

export function Button({
  asChild = false,
  children,
  className,
  icon: Icon,
  size,
  variant,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonVariantProps & {
    asChild?: boolean;
    children: ReactNode;
    icon?: LucideIcon;
  }) {
  const Component = asChild ? Slot : "button";

  return (
    <Component
      className={cn(buttonVariants({ size, variant }), className)}
      {...props}
    >
      {Icon ? <Icon aria-hidden="true" className="h-4 w-4" /> : null}
      {children}
    </Component>
  );
}

export function ButtonLink({
  children,
  className,
  href = "#",
  icon: Icon,
  size = "md",
  variant = "secondary",
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  children: ReactNode;
  icon?: LucideIcon;
} & ButtonVariantProps) {
  return (
    <a
      className={cn(buttonVariants({ size, variant }), className)}
      href={href}
      {...props}
    >
      {Icon ? <Icon aria-hidden="true" className="h-4 w-4" /> : null}
      {children}
    </a>
  );
}
