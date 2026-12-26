export type CardShape = "wide" | "tall";

export type ShareTask = "copy" | "download";

export type ShareProps = {
  card: string;
  page: string;
  text: string;
  filename: string;
  owner?: string;
  isPlain?: boolean;
};

export type ShareDialogProps = {
  image: string;
  url: string;
  text: string;
  filename: string;
  getImage: () => Promise<Blob>;
  onClose: () => void;
};

export type ShareLinkProps = { login: string };
