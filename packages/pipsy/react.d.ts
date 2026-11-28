// pipsy/react — type declarations (React is a peer dependency).
import type { IllustrationName } from "./dist/names";

export interface PipsyProps {
  /** Registry name of the illustration (kebab-case). */
  name: IllustrationName | (string & {});
  /** Rendered width and height. */
  size?: number | string;
  /** Accessible label; omit for decorative art. */
  label?: string;
  /** Keep CSS animations running (default true). `false` freezes the art on
   *  its static story frame by setting `data-pipsy-static="true"`. */
  animate?: boolean;
  /** Extra class on the wrapper span. */
  className?: string;
}

export declare function Pipsy(props: PipsyProps): any;
