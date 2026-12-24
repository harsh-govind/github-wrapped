export type Guest = {
  me: string | null;
  recent: string[];
  starAsked: boolean;
};

export type RememberVisitProps = { login: string };

export type GuestMeProps = { login: string };

export type GuestPlace = { login: string; place: number; count: number } | null;

export type GuestPlaceProps = { period: string; date: string };
