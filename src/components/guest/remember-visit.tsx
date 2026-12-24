"use client";

import { useEffect } from "react";

import { rememberVisit } from "@/lib/guest/store";
import type { RememberVisitProps } from "@/types";

export function RememberVisit({ login }: RememberVisitProps) {
  useEffect(() => rememberVisit(login), [login]);
  return null;
}
