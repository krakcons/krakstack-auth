export const emailDescription = (message: string, email: string, name?: string) => {
  const [before, after] = message.split("{email}", 2);
  const withName = (part: string | undefined) =>
    name === undefined ? part : part?.replace("{name}", () => name);

  return after === undefined ? withName(before) : (
    <>
      {withName(before)}
      <strong className="font-semibold">{email}</strong>
      {withName(after)}
    </>
  );
};
