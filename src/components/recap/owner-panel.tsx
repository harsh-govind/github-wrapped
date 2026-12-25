import { SignInButton } from "@/components/auth/sign-in-button";
import { LeaveButton } from "@/components/auth/leave-button";
import { RefreshForm } from "@/components/recap/refresh-form";
import { leave, signIn } from "@/lib/auth/actions";
import { currentMember } from "@/lib/auth/session";
import type { OwnerPanelProps } from "@/types";

export async function OwnerPanel({ id, login }: OwnerPanelProps) {
  const me = await currentMember();
  if (me && me.id !== id) return null;
  if (!me) {
    return (
      <aside id="owner" className="owner">
        <p>
          <b>Is this you?</b> Sign in to refresh your numbers or leave the
          leaderboard. Only you can.
        </p>
        <form action={signIn}>
          <input type="hidden" name="page" value={`/${login}`} />
          <SignInButton className="button quiet" place="profile">
            Sign in with GitHub
          </SignInButton>
        </form>
      </aside>
    );
  }
  return (
    <aside id="owner" className="owner">
      <p>
        <b>This is your profile.</b> Only you can refresh it or take it off the
        leaderboard.
      </p>
      <RefreshForm />
      <form action={leave}>
        <LeaveButton />
      </form>
    </aside>
  );
}
