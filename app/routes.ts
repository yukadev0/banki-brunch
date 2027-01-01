import {
  type RouteConfig,
  index,
  prefix,
  route,
} from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),

  route("brunch-room", "routes/brunch-room.tsx"),
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.tsx"),

  route("users/:id", "routes/users/$id.tsx"),

  ...prefix("questions", [
    route("new", "routes/questions/new.tsx"),
    route(":id", "routes/questions/$id.tsx"),
    route(":id/edit", "routes/questions/$id.edit.tsx"),
  ]),

  ...prefix("tags", [
    index("routes/tags/index.tsx"),
    route(":slug", "routes/tags/$slug.tsx"),
  ]),

  ...prefix("api", [
    route("vote", "routes/api/vote.tsx"),
    route("room-hint", "routes/api/room-hint.tsx"),
    route("auth/*", "routes/api/auth.$.tsx"),
  ]),

  route("sitemap.xml", "routes/sitemap.xml.tsx"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
