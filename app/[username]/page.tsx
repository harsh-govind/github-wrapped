import { redirect } from "next/navigation";
import { connection } from "next/server";

/** Lets people swap github.com for this site's address in any profile link. */
export default async function Profile({ params }: PageProps<"/[username]">) {
  const { username } = await params;
  await connection();
  redirect(`/${username}/${new Date().getUTCFullYear()}`);
}
