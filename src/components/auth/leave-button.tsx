"use client";

export function LeaveButton() {
  return (
    <button
      className="leave"
      onClick={(event) => {
        if (
          !confirm(
            "Leave the leaderboard? This deletes everything we keep about you, and looking you up won’t add you back. You can sign in again to rejoin.",
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      Leave the leaderboard
    </button>
  );
}
