import { cn } from "@/lib/cn";

export const cardClass =
  "grid min-w-0 grid-cols-1 gap-3 rounded-box border border-border bg-surface p-4";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn(cardClass, className)} {...props} />;
}
