import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("questions/new", "routes/questions.new.tsx"),
  route("tags", "routes/tags.tsx"),
  route("brunch-room", "routes/brunch-room.tsx"),
  route("login", "routes/login.tsx"),
  route("register", "routes/register.tsx"),
  route("logout", "routes/logout.tsx"),
  route("api/auth/*", "routes/api.auth.$.tsx"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
