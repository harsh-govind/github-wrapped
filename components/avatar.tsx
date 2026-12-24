import Image from "next/image";

/** GitHub's CDN already resizes, so the image is served from there directly. */
export function Avatar({ id, size }: { id: number; size: number }) {
  return (
    <Image
      className="avatar" src={`https://avatars.githubusercontent.com/u/${id}?s=${size * 2}`}
      width={size} height={size} alt="" unoptimized
    />
  );
}
