import { NotFoundState } from "~/features/not-found/NotFoundState";

export const meta = () => [{ title: "Not Found — Banki Brunch" }];

export default function NotFound() {
  return <NotFoundState />;
}
