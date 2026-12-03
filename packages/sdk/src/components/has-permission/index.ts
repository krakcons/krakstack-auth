export const hasPermission = (
  actions: ReadonlyArray<string> | ReadonlySet<string>,
  permission: string,
) => {
  for (const action of actions) {
    if (action === permission) return true;
  }
  return false;
};
