import Image from "next/image";

import { GitHubMark } from "@/components/brand/github-mark";
import { XMark } from "@/components/brand/x-mark";
import {
  CREATOR_GITHUB_URL,
  CREATOR_HANDLE,
  CREATOR_LOGIN,
  CREATOR_X_URL,
} from "@/constants";

export function CreatorLinks() {
  return (
    <span className="creator">
      <a
        className="creator-name"
        href={CREATOR_X_URL}
        target="_blank"
        rel="noopener"
      >
        <Image
          className="avatar"
          src={`https://github.com/${CREATOR_LOGIN}.png?size=40`}
          width={20}
          height={20}
          alt=""
          unoptimized
        />
        <span>
          by <b>{CREATOR_HANDLE}</b>
        </span>
      </a>
      <span className="creator-icons">
        <a
          href={CREATOR_X_URL}
          target="_blank"
          rel="noopener"
          aria-label="Creator on X"
        >
          <XMark size={13} />
        </a>
        <a
          href={CREATOR_GITHUB_URL}
          target="_blank"
          rel="noopener"
          aria-label="Creator on GitHub"
        >
          <GitHubMark size={15} />
        </a>
      </span>
    </span>
  );
}

export function CreatorMenuLinks() {
  return (
    <span className="creator-card">
      <span className="creator-card-name">
        <Image
          className="avatar"
          src={`https://github.com/${CREATOR_LOGIN}.png?size=40`}
          width={20}
          height={20}
          alt=""
          unoptimized
        />
        <span>
          by <b>{CREATOR_HANDLE}</b>
        </span>
      </span>
      <span className="creator-card-links">
        <a href={CREATOR_X_URL} target="_blank" rel="noopener">
          <XMark size={12} /> X
        </a>
        <a href={CREATOR_GITHUB_URL} target="_blank" rel="noopener">
          <GitHubMark size={14} /> GitHub
        </a>
      </span>
    </span>
  );
}
