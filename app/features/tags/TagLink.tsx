import { Link } from "react-router";
import { Badge } from "~/components/ui/Badge";

export function TagLink({ name, to }: { name: string; to: string }) {
  return (
    <Link to={to}>
      <Badge>#{name}</Badge>
    </Link>
  );
}
