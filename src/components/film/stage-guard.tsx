"use client";

import { Component } from "react";

import { trackError } from "@/lib/analytics/client";
import type { StageGuardProps } from "@/types";

// The 3D stage is decoration. If WebGL is missing or the GPU drops the
// context (common on iPhones), hide the stage instead of the whole page.
export class StageGuard extends Component<
  StageGuardProps,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    trackError(error, { boundary: "stage" });
    this.props.onFail();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
