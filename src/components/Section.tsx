import Link from "next/link";
import type { ReactNode } from "react";

export function Section({
  title,
  icon,
  href,
  linkLabel = "Ver todas",
  children,
}: {
  title: string;
  icon?: ReactNode;
  href?: string;
  linkLabel?: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-10">
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="flex items-center gap-2 text-xl font-extrabold md:text-2xl">
          {icon}
          {title}
        </h2>
        {href ? (
          <Link href={href} className="shrink-0 text-sm font-semibold text-marca hover:underline">
            {linkLabel} →
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}
