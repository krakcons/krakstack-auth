import { useState } from "react";

export const useOpenedOnce = (open: boolean) => {
  const [opened, setOpened] = useState(open);

  if (open && !opened) setOpened(true);

  return opened || open;
};
