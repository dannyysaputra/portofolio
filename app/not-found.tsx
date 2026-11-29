import type { Metadata } from "next";
import Button from "@/components/ui/Button";
import { notFoundCopy } from "@/data/sections";

export const metadata: Metadata = {
  title: notFoundCopy.title,
};

// Any address with no page, `/projects/<unknown>` included: the site's own
// look, one heading, and a way back. `#main` is the skip link's target.
export default function NotFound() {
  return (
    <main id="main" className="not-found">
      <h1 className="type-title">{notFoundCopy.title}</h1>
      <p>{notFoundCopy.body}</p>
      <Button href="/">{notFoundCopy.back}</Button>
    </main>
  );
}
