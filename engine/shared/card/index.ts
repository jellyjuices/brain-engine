export interface CardLine {
  date: string;
  text: string;
  path: string;
}

export interface CardRelation {
  direction: "out" | "in";
  path: string;
  title: string;
  role?: string;
  heading: string;
  time?: string;
}
