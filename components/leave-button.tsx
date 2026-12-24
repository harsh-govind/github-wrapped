"use client";

export function LeaveButton() {
  return (
    <button
      onClick={(event) => {
        if (!confirm("Leave the race? This deletes your commits and wins from the board. You can sign in again to rejoin.")) {
          event.preventDefault();
        }
      }}
    >
      Leave the race
    </button>
  );
}
