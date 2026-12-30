/** Pure type surface shared by the automation client and the static scriptc target. */

export interface LiveAutomationRenderer {
  simulateClick(x: number, y: number, button?: number, modifiers?: string): void
  simulateMouseDown(
    x: number,
    y: number,
    button?: number,
    modifiers?: string
  ): void
  simulateMouseUp(x: number, y: number, button?: number, modifiers?: string): void
  simulateMouseMove(
    x: number,
    y: number,
    pressedButton?: number,
    modifiers?: string
  ): void
  simulateScrollWheel(
    x: number,
    y: number,
    deltaX: number,
    deltaY: number,
    modifiers?: string
  ): void
  simulateKeystrokes?(keystrokes: string): void
  simulateKeyDown?(keystroke: string, isHeld?: boolean): void
  simulateKeyUp?(keystroke: string): void
  tick?(): void
  focusElement(elementId: number): void
  blur(): void
  scrollTo(elementId: number, x: number, y: number): void
  scrollIntoView(elementId: number): void
  getScrollOffset(elementId: number): number[] | null
  getAllText(): string[]
  getPaintedText(): string[]
  getSelectedText(): string | null
  clearSelection(): void
  captureScreenshot?(path: string): void
  getAutomationTree(): string
  getElementBounds(elementId: number): { x: number; y: number; width: number; height: number } | null
  clockPause(): number
  clockSet(nowMs: number): number
  clockFastForward(deltaMs: number): number
  clockResume(): number
}

