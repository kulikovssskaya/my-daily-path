"use client";

import * as React from "react";
import { ChevronRight, Play, Square, Timer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTimerStore, formatTimerElapsed } from "@/stores/timerStore";

export function WorkTimerBar({ className }: { className?: string }) {
  const active = useTimerStore((s) => s.active);
  const title = useTimerStore((s) => s.title);
  const setTitle = useTimerStore((s) => s.setTitle);
  const start = useTimerStore((s) => s.start);
  const stop = useTimerStore((s) => s.stop);

  const [open, setOpen] = React.useState(false);
  const [elapsedMs, setElapsedMs] = React.useState(0);
  const [lastMessage, setLastMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (active) setOpen(true);
  }, [active]);

  React.useEffect(() => {
    if (!active) {
      setElapsedMs(0);
      return;
    }
    const tick = () => setElapsedMs(Date.now() - active.startedAt);
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  React.useEffect(() => {
    if (!lastMessage) return;
    const id = window.setTimeout(() => setLastMessage(null), 4000);
    return () => window.clearTimeout(id);
  }, [lastMessage]);

  const handleStop = () => {
    const session = stop();
    if (!session) return;
    if (session.savedToCalendar) {
      setLastMessage(
        `Saved ${formatTimerElapsed((session.endedAt ?? 0) - session.startedAt)} to calendar`
      );
    } else {
      setLastMessage("Under a minute, not saved");
    }
  };

  const runningPanel = (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">
          Running
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 shrink-0"
          onClick={() => setOpen(false)}
          aria-label="Collapse timer"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
      <div className="space-y-1 text-center">
        <p className="line-clamp-2 text-sm font-medium">{active?.title}</p>
        <p className="text-4xl font-semibold tabular-nums tracking-tight">
          {formatTimerElapsed(elapsedMs)}
        </p>
      </div>
      <Button variant="destructive" className="w-full" onClick={handleStop}>
        <Square className="size-3.5 fill-current" />
        Stop
      </Button>
    </div>
  );

  const setupPanel = (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 scrollbar-thin">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">
          Timer
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 shrink-0"
          onClick={() => setOpen(false)}
          aria-label="Collapse timer"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") start();
        }}
        placeholder="Title"
        aria-label="Title"
        className="w-full rounded-lg border bg-background px-2.5 py-1.5 text-sm"
      />

      <div className="flex gap-2 pt-1">
        <Button className="flex-1" size="sm" onClick={() => start()}>
          <Play className="size-3.5" />
          Start
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setTitle("");
            setOpen(false);
          }}
        >
          Cancel
        </Button>
      </div>

      {lastMessage ? (
        <p className="text-[11px] leading-snug text-muted-foreground">{lastMessage}</p>
      ) : null}
    </div>
  );

  const collapsedRail = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="flex h-full w-full flex-col items-center justify-center gap-2 py-4 text-muted-foreground transition-colors hover:text-foreground"
      aria-label="Open timer"
      title="Timer"
    >
      <Timer className={cn("size-5", active && "animate-pulse text-primary")} />
      {active ? (
        <span className="origin-center rotate-180 text-[10px] tabular-nums [writing-mode:vertical-rl]">
          {formatTimerElapsed(elapsedMs)}
        </span>
      ) : null}
    </button>
  );

  return (
    <>
      {/* Desktop: right rail inside layout */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col transition-[width] duration-200 md:flex",
          open ? "w-72" : "w-11",
          className
        )}
      >
        {open ? (active ? runningPanel : setupPanel) : collapsedRail}
      </aside>

      {/* Mobile: slide-over from the right */}
      <div className="md:hidden">
        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={cn(
              "fixed right-0 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-1 rounded-l-xl border border-r-0 bg-card px-2 py-3 shadow-lg",
              active && "border-primary/30 bg-primary/5"
            )}
            aria-label="Open timer"
          >
            <Timer className={cn("size-5", active && "animate-pulse text-primary")} />
            {active ? (
              <span className="text-[10px] tabular-nums">
                {formatTimerElapsed(elapsedMs)}
              </span>
            ) : null}
          </button>
        ) : (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/40"
              onClick={() => !active && setOpen(false)}
              aria-hidden
            />
            <aside
              className={cn(
                "fixed inset-y-0 right-0 z-50 flex w-72 max-w-[85vw] flex-col bg-canvas shadow-xl",
                active && "border-primary/20 bg-primary/5"
              )}
            >
              <div className="flex items-center justify-end border-b p-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => setOpen(false)}
                  aria-label="Close timer"
                >
                  <X className="size-4" />
                </Button>
              </div>
              {active ? runningPanel : setupPanel}
            </aside>
          </>
        )}
      </div>
    </>
  );
}
