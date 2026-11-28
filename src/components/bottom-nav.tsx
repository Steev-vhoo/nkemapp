"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartIcon, PeopleIcon, UserIcon } from "./icons";

const items = [
  { href: "/people", label: "My people", Icon: PeopleIcon },
  { href: "/saved", label: "Saved", Icon: HeartIcon },
  { href: "/me", label: "Me", Icon: UserIcon },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 mx-auto grid h-[76px] w-full max-w-md grid-cols-3 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(30,26,29,0.05)]"
    >
      {items.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-1 text-xs ${
              active ? "font-bold text-pink-dark" : "text-muted"
            }`}
          >
            <Icon size={22} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
