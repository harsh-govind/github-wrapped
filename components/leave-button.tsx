"use client";

export function LeaveButton() {
  return (
    <button
      onClick={(event) => {
        if (!confirm("Leave the leaderboard? This deletes your commits and wins from it. You can sign in again to rejoin.")) {
          event.preventDefault();
        }
      }}
    >
      Leave the leaderboard
    </button>
  );
}
