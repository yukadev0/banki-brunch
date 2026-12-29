import { Link } from "react-router";

export function TagLink({ name, to }: { name: string; to: string }) {
  return (
    <Link
      to={to}
      className="font-mono text-xs text-muted underline-offset-4 hover:text-accent hover:underline"
    >
      #{name}
    </Link>
  );
}
