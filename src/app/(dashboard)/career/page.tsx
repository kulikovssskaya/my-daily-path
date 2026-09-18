import { redirect } from "next/navigation";

/** Work / Career removed from nav — redirect old links to Progress. */
export default function CareerPage() {
  redirect("/progress");
}
