import { runD1 } from "./helpers";

export default function globalTeardown() {
  // Cascading foreign keys clean up sessions, questions, answers, votes,
  // room participation and room hints belonging to the E2E users.
  runD1("DELETE FROM user WHERE id LIKE 'e2e-%';");
}
