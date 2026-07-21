export { auth as middleware } from "@/lib/auth";

export const config = {
  // Beschermt alle dashboard-routes; auth.ts stuurt niet-ingelogde gebruikers
  // automatisch door naar /login (zie pages.signIn in de NextAuth-config).
  matcher: ["/r/:path*", "/select-restaurant"],
};
