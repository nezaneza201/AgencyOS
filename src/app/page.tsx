import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { Workspace } from "@/components/workspace";
export default async function Home() {
  const session = await auth.api.getSession({ headers: await headers() });
  return <Workspace initialUser={session?.user ? { name: session.user.name, email: session.user.email } : null} />;
}