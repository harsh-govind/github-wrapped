import { useSyncExternalStore } from "react";

import { EMPTY_GUEST } from "@/constants";
import { getGuest, subscribeToGuest } from "@/lib/guest/store";

export const useGuest = () =>
  useSyncExternalStore(subscribeToGuest, getGuest, () => EMPTY_GUEST);
