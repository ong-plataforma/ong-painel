import Link from "next/link";
import { DocumentTitle } from "@/components/states";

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
      <div className="grid min-w-0 gap-1">
        {back && (
          <Link href={back.href} className="justify-self-start py-1 text-sm underline">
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
