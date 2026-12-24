import { CHEER_EVENT } from "@/constants";

export const cheer = () => dispatchEvent(new Event(CHEER_EVENT));
