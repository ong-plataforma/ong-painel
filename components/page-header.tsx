import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { DocumentTitle } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function PageHeader({
  title,
  back,
  actions,
  children,
}: {
  title: string;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <DocumentTitle title={title} />
      <div className={cn("grid min-w-0", back ? "gap-2" : "gap-1")}>
        {back && (
          <Link
            href={back.href}
            className={cn(buttonVariants({ variant: "ghost" }), "justify-self-start")}
          >
            <ArrowLeft aria-hidden="true" size={16} />
            {back.label}
          </Link>
        )}
        <h1 className="text-2xl font-semibold break-words">{title}</h1>
        {children}
      </div>
      {actions && (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{actions}</div>
      )}
    </div>
  );
}
