import { ViewTransition, type ReactNode } from "react";

/**
 * Wrap each page's content so it slides when a link carries a "nav-forward" or "nav-back"
 * transition type. Lives in each page (not the layout) because layouts persist across navigations.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}
      exit={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
