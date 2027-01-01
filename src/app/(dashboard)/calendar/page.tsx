import type { Metadata } from "next";
import { CalendarWorkspace } from "@/components/schedule/CalendarWorkspace";

export const metadata: Metadata = { title: "Calendar" };

/** No PageShell here: the calendar has its own header and fills the screen exactly. */
export default function CalendarPage() {
  return <CalendarWorkspace />;
}
