import Link from "next/link";
import { HeartMark } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <HeartMark size={64} />
      <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em]">We couldn&apos;t find that</h1>
      <p className="text-muted">The page or person you&apos;re looking for isn&apos;t here.</p>
      <Link href="/people" className="flex h-12 items-center rounded-[14px] bg-pink px-6 font-bold text-white">
        Back to my people
      </Link>
    </main>
  );
}
