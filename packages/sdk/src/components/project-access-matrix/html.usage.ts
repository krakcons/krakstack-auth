import type { Html } from "effect/ui/html";
import {
  ProjectAccessMatrix,
  type ProjectAccessMatrixProps,
} from "@krak-stack/auth/project-access-matrix/html";

export const accessReference = (
  h: Html.H<never>,
  props: ProjectAccessMatrixProps,
) => ProjectAccessMatrix(h, { props });
