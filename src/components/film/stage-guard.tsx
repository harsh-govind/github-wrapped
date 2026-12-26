"use client";

import { Component } from "react";

import { trackError } from "@/lib/analytics/client";
import type { StageGuardProps, StageGuardState } from "@/types";

export class StageGuard extends Component<StageGuardProps, StageGuardState> {
  state: StageGuardState = { failed: false };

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
