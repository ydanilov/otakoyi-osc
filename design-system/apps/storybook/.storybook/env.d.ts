declare module "*.css";

// Only the portal is used (checks overlay); React DOM ships no types of its own.
declare module "react-dom" {
  import type { ReactNode, ReactPortal } from "react";
  export function createPortal(children: ReactNode, container: Element): ReactPortal;
}
