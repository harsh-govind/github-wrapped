import Image from "next/image";
import type { AvatarProps } from "@/types";

export function Avatar({ id, size }: AvatarProps) {
  return (
    <Image
      className="avatar"
      src={`https://avatars.githubusercontent.com/u/${id}?s=${size * 2}`}
      width={size}
      height={size}
      alt=""
      unoptimized
    />
  );
}
