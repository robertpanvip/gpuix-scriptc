export default function binaryToComparableString(view: $ArrayBufferView): string {
  return String.fromCharCode.apply(String, new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
}