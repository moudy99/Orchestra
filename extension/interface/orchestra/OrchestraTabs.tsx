import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import { cn } from "~/lib/utils";

export const rise =
  "transition-[opacity,translate] duration-500 ease-drawer starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none";

export function riseDelay(index: number): CSSProperties {
  return { transitionDelay: index * 60 + "ms" };
}

export type TabItem<T extends string> = Readonly<{ id: T; label: string; icon: ReactNode }>;

export function OrchestraTabs<T extends string>(props: {
  label: string;
  prefix: string;
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  iconsOnPhone?: boolean;
  className?: string;
}) {
  const count = props.items.length;
  const at = Math.max(
    0,
    props.items.findIndex((item) => item.id === props.value),
  );
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = keyTarget(event.key, at, count);
    if (target === undefined) return;
    event.preventDefault();
    const next = props.items[target];
    if (!next) return;
    props.onChange(next.id);
    document.getElementById(props.prefix + "-tab-" + next.id)?.focus();
  };
  return (
    <div
      role="tablist"
      aria-label={props.label}
      onKeyDown={move}
      className={cn(
        "relative grid auto-cols-fr grid-flow-col rounded-xl bg-muted/70 p-1 ring-1 ring-border/60",
        props.className,
      )}
    >
      <TabIndicator at={at} count={count} />
      {props.items.map((item) => (
        <button
          key={item.id}
          id={props.prefix + "-tab-" + item.id}
          type="button"
          role="tab"
          aria-selected={props.value === item.id}
          aria-controls={props.prefix + "-panel"}
          tabIndex={props.value === item.id ? 0 : -1}
          onClick={() => props.onChange(item.id)}
          className={cn(
            "relative flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5 [&_svg]:transition-colors",
            props.value === item.id &&
              "text-foreground [&_svg]:text-emerald-600 dark:[&_svg]:text-emerald-400",
          )}
        >
          {item.icon}
          <span className={props.iconsOnPhone ? "max-sm:sr-only" : undefined}>{item.label}</span>
        </button>
      ))}
    </div>
  );
}

export function OrchestraTabPanel(props: {
  prefix: string;
  value: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      key={props.value}
      role="tabpanel"
      id={props.prefix + "-panel"}
      aria-labelledby={props.prefix + "-tab-" + props.value}
      className={cn(rise, props.className)}
    >
      {props.children}
    </div>
  );
}

function keyTarget(key: string, at: number, count: number): number | undefined {
  const keys: Readonly<Record<string, number>> = {
    ArrowRight: (at + 1) % count,
    ArrowLeft: (at - 1 + count) % count,
    Home: 0,
    End: count - 1,
  };
  return keys[key];
}

function TabIndicator(props: { at: number; count: number }) {
  return (
    <span
      aria-hidden
      className="absolute inset-y-1 start-1 translate-x-[calc(var(--tab-at)*100%)] rounded-lg bg-background shadow-sm ring-1 ring-border/70 transition-transform duration-300 ease-drawer motion-reduce:transition-none rtl:translate-x-[calc(var(--tab-at)*-100%)]"
      style={
        { width: `calc((100% - 0.5rem) / ${props.count})`, "--tab-at": props.at } as CSSProperties
      }
    />
  );
}
