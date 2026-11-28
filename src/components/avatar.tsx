import { colourStyle, initials } from "@/lib/constants";

export function Avatar({
  name,
  colour,
  size = "md",
  solid = false,
}: {
  name: string;
  colour: string;
  size?: "md" | "lg";
  solid?: boolean;
}) {
  const c = colourStyle(colour);
  const dims = size === "lg" ? "h-16 w-16 text-xl" : "h-[50px] w-[50px] text-[15px]";
  const tone = solid ? `${c.solid} text-white` : `${c.soft} ${c.text}`;
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-extrabold ${dims} ${tone}`}
    >
      {initials(name)}
    </span>
  );
}
