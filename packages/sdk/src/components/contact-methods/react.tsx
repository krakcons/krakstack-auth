import type { ReactNode } from "react";
import { contactMethodsClasses as classes } from "./classes.js";

export const ContactMethodsSection = ({
  title,
  description,
  localeControl,
  children,
}: {
  title: string;
  description?: string;
  localeControl?: ReactNode;
  children: ReactNode;
}) => (
  <section className={classes.section}>
    <div className={classes.header}>
      <div className={classes.heading}>
        <h3 className={classes.title}>{title}</h3>
        {description && <p className={classes.description}>{description}</p>}
      </div>
      {localeControl}
    </div>
    {children}
  </section>
);

export const ContactMethodsGroup = ({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) => (
  <div className={classes.group}>
    {title && <h4 className={classes.groupTitle}>{title}</h4>}
    {children}
  </div>
);
