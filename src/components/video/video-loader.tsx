import { LogoMark } from "@/components/brand/logo";
import type { VideoLoaderProps } from "@/types";

export function VideoLoader({ label }: VideoLoaderProps) {
  return (
    <div className="video-loader" role="status">
      <LogoMark size={56} />
      <p>{label}</p>
    </div>
  );
}
