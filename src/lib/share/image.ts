export async function copyImage(image: Promise<Blob>): Promise<boolean> {
  try {
    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": image }),
    ]);
    return true;
  } catch {
    return false;
  }
}

export function canShareFiles(): boolean {
  if (!matchMedia("(pointer: coarse)").matches) return false;
  const file = new File([""], "card.png", { type: "image/png" });
  return navigator.canShare?.({ files: [file] }) ?? false;
}

export const postUrl = (text: string, url?: string) =>
  `https://x.com/intent/post?${new URLSearchParams({
    text: url ? `${text}\n` : text,
    ...(url ? { url } : {}),
  })}`;
