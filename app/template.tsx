import { ViewTransition } from "react";

// A new template is made for every page, so the old one fades out and the new
// one fades in. The styles are in globals.css.
const Template = ({ children }: { children: React.ReactNode }) => (
  <ViewTransition enter="page" exit="page" default="none">
    <div>{children}</div>
  </ViewTransition>
);

export default Template;
