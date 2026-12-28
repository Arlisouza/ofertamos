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
    <section className="mb-8 md:mb-10">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="flex min-w-0 items-center gap-2 text-xl font-extrabold leading-tight md:text-2xl [&>svg]:shrink-0">
          {icon}
          {title}
        </h2>
        {href ? (
          <Link href={href} className="shrink-0 text-sm font-semibold text-marca-escuro hover:underline">
            {linkLabel} →
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}
