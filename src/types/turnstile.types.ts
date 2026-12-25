export type TurnstileResult = {
  success: boolean;
  action?: string;
  hostname?: string;
};

export type TurnstileOptions = {
  sitekey: string;
  action: string;
  theme: "dark";
  appearance: "interaction-only";
  callback: (token: string) => void;
  "error-callback": () => void;
};

export type Turnstile = {
  render: (element: HTMLElement, options: TurnstileOptions) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}
