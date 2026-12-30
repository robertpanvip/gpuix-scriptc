import ReactVersion from "shared/ReactVersion";
export const FLIGHT_TEE_VERSION: string = ReactVersion;
export type FlightTeeDispatcher = {
  readonly c: (tee: FlightTee) => boolean;
  readonly b: (tee: FlightTee, id: number) => null | FlightTeeRow;
  readonly f: (tee: FlightTee, row: FlightTeeRow, value: unknown) => void;
  readonly a: (tee: FlightTee, row: FlightTeeRow) => void;
  readonly e: (tee: FlightTee) => void;
  readonly m: (tee: FlightTee, type: unknown, key: unknown, props: unknown, owner: unknown, stack: unknown, validated: number) => unknown;
  readonly d: (tee: FlightTee, parent: Object, key: string, value: string) => unknown;
  readonly w: (tee: FlightTee, row: string) => void;
  readonly t: (tee: FlightTee, id: number, text: string) => void;
  readonly y: (tee: FlightTee, id: number, tag: number, bytes: Uint8Array) => void;
  readonly C: (tee: FlightTee) => void;
  readonly X: (tee: FlightTee, error: unknown) => void;
};
export type FlightTee = {
  readonly _version: string;
  readonly _dispatcher: FlightTeeDispatcher;
  readonly _elementFields: Object;
};
export type FlightTeeRow = {};