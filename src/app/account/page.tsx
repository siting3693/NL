import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPanel } from "@/components/auth/account-panel";
import { getAuthenticatedUser } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Account",
};

export default async function AccountPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/sign-in?expired=1");

  return <AccountPanel user={user} />;
}
