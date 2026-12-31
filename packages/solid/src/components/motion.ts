import { createEffect, useContext } from "#solid"
import { merge, omit } from "#solid-store-utils"
import type { JSX } from "../jsx-runtime.js"
import type { MotionProps, SolidHostProps } from "../jsx-runtime.js"
import { createElement, spread } from "../universal.js"
import { PresenceContext, type PresenceContextValue } from "./animate-presence.js"
import { pickProps } from "./props.js"

export interface MotionDivProps extends SolidHostProps, MotionProps {}

function MotionDiv(props: MotionDivProps): JSX.Element {
  const keys = ["initial", "animate", "exit", "transition"] as const
  // Bind generic Solid runtime helpers to concrete signatures inside the
  // component so ScriptC lowers the call sites without widening results to any.
  type MotionKey = (typeof keys)[number]
  const omitMotion: (props: MotionDivProps, ...keys: readonly MotionKey[]) =>
    Omit<MotionDivProps, MotionKey> = omit
  const mergeMotion: (...sources: unknown[]) => Record<string, unknown> = merge
  const readPresence: (context: typeof PresenceContext) =>
    PresenceContextValue | null = useContext
  const motionProps = pickProps(props, keys)
  const hostProps = omitMotion(props, ...keys)
  const presence: PresenceContextValue | null = readPresence(PresenceContext)
  createEffect(
    () => ({
      isPresent: presence?.isPresent() ?? true,
      exit: motionProps.exit,
    }),
    ({ isPresent, exit }) => {
      if (presence && !isPresent && !exit) presence.safeToRemove()
    }
  )
  const element = createElement("div")
  let generation = 0
  let targetKey: string | undefined
  spread(element, mergeMotion(hostProps, {
    get motion() {
      const isExit = Boolean(presence && !presence.isPresent() && motionProps.exit)
      const initial = presence?.initial === false ? false : motionProps.initial
      const animate = isExit ? motionProps.exit! : motionProps.animate
      const nextKey = JSON.stringify([isExit, initial, animate, motionProps.transition])
      if (nextKey !== targetKey) {
        targetKey = nextKey
        generation += 1
      }
      return {
        generation,
        isExit,
        initial,
        animate,
        exit: motionProps.exit,
        transition: motionProps.transition,
      }
    },
    onMotionComplete(event) {
      if (event.motionGeneration !== generation) return
      hostProps.onMotionComplete?.(event)
      if (presence && !presence.isPresent()) presence.safeToRemove()
    },
  } as Record<string, unknown>))
  return element as never
}

export const motion = { div: MotionDiv } as const
