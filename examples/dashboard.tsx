/**
 * PAN Component Kit Dashboard
 *
 * Renders every component-kit primitive in a single overview screen so the
 * scriptc static layout, context propagation and native rendering can be
 * verified together.
 */

import { useState } from "react"
import type { StyleDesc } from "../packages/react/src/types/host.ts"
import { render } from "@ts-pan/react"
import { Button } from "../packages/react/src/components/button.tsx"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
} from "../packages/react/src/components/select.tsx"
import {
  Combobox,
  ComboboxInput,
  ComboboxTrigger,
  ComboboxValue,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxSeparator,
} from "../packages/react/src/components/combobox.tsx"
import {
  Dialog,
  DialogTrigger,
  DialogPortal,
  DialogBackdrop,
  DialogPopup,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "../packages/react/src/components/dialog.tsx"
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "../packages/react/src/components/tooltip.tsx"
import { AnimatePresence } from "../packages/react/src/components/animate-presence.ts"
import { motion } from "../packages/react/src/components/index.ts"
import { FloatingLayer } from "../packages/react/src/components/floating.tsx"

const BG = "#0b0e14"
const PANEL = "#141a26"
const PANEL_ALT = "#1a2231"
const BORDER = "#273145"
const TEXT = "#e6edf7"
const MUTED = "#8b9bb4"
const ACCENT = "#6c8cff"
const GREEN = "#4ade80"
const CORAL = "#f87171"
const AMBER = "#fbbf24"

const CARD_STYLE = {
  backgroundColor: PANEL,
  borderWidth: 1,
  borderColor: BORDER,
  borderRadius: 12,
  padding: 16,
}

const LABEL_STYLE = {
  fontSize: 12,
  color: MUTED,
  marginBottom: 8,
}

const BUTTON_BASE: StyleDesc = {
  backgroundColor: ACCENT,
  color: "#ffffff",
  borderRadius: 8,
  padding: 10,
  paddingLeft: 16,
  paddingRight: 16,
  fontSize: 13,
  fontWeight: "600",
  borderWidth: 0,
  cursor: "pointer",
  whiteSpace: "nowrap",
}

function MetricCard(props: { title: string; value: string; delta: string; positive: boolean }) {
  return (
    <div style={{ ...CARD_STYLE, flexGrow: 1, minWidth: 180 }}>
      <div style={LABEL_STYLE}>{props.title}</div>
      <div style={{ fontSize: 28, fontWeight: "700", color: TEXT, marginBottom: 6 }}>
        {props.value}
      </div>
      <div style={{ fontSize: 12, color: props.positive ? GREEN : CORAL }}>
        {props.delta}
      </div>
    </div>
  )
}

function NavItem(props: { label: string; active: boolean }) {
  return (
    <div
      style={{
        padding: 10,
        paddingLeft: 14,
        paddingRight: 14,
        borderRadius: 8,
        backgroundColor: props.active ? "#22304d" : "transparent",
        color: props.active ? TEXT : MUTED,
        fontSize: 13,
        fontWeight: props.active ? "600" : "400",
        marginBottom: 4,
      }}
    >
      {props.label}
    </div>
  )
}

function Dashboard() {
  const [clicks, setClicks] = useState<number>(0)
  const [region, setRegion] = useState<string>("us-east")
  const [highlight, setShowHighlight] = useState<boolean>(true)
  const [selectedCombo, setSelectedCombo] = useState<string>("")

  return (
    <TooltipProvider delayDuration={100}>
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          width: 1200,
          height: 820,
          backgroundColor: BG,
        }}
      >
        {/* Sidebar */}
        <div
          style={{
            width: 210,
            backgroundColor: PANEL,
            borderWidth: 0,
            borderRightWidth: 1,
            borderColor: BORDER,
            padding: 20,
          }}
        >
          <div style={{ fontSize: 17, fontWeight: "700", color: TEXT, marginBottom: 4 }}>
            PAN Studio
          </div>
          <div style={{ fontSize: 11, color: MUTED, marginBottom: 28 }}>
            Component Kit · scriptc
          </div>
          <NavItem label="Overview" active={true} />
          <NavItem label="Analytics" active={false} />
          <NavItem label="Components" active={false} />
          <NavItem label="Deployments" active={false} />
          <NavItem label="Settings" active={false} />
          <div
            style={{
              marginTop: 280,
              padding: 12,
              borderRadius: 8,
              backgroundColor: PANEL_ALT,
              fontSize: 11,
              color: MUTED,
            }}
          >
            Native renderer · 0 errors
          </div>
        </div>

        {/* Main */}
        <div
          style={{
            flexGrow: 1,
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          {/* Top bar */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ fontSize: 22, fontWeight: "700", color: TEXT }}>
                Dashboard
              </div>
              <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>
                All component-kit primitives
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "row", gap: 10, alignItems: "center" }}>
              <Tooltip defaultOpen={true}>
                <TooltipTrigger asChild={true}>
                  <Button
                    style={{ ...BUTTON_BASE, backgroundColor: PANEL_ALT, color: MUTED, padding: 10 }}
                  >
                    ?
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={8}>
                  <div style={{ padding: 8, fontSize: 12, color: TEXT }}>
                    TooltipContent · FloatingLayer
                  </div>
                </TooltipContent>
              </Tooltip>
              <Dialog>
                <DialogTrigger asChild={true}>
                  <Button style={BUTTON_BASE}>New report</Button>
                </DialogTrigger>
                <DialogPortal>
                  <DialogBackdrop
                    style={{ backgroundColor: "#000000", opacity: 0.6 }}
                  />
                  <DialogPopup
                    style={{
                      ...CARD_STYLE,
                      width: 380,
                      padding: 24,
                      borderWidth: 1,
                      borderColor: BORDER,
                    }}
                  >
                    <DialogTitle>
                      <div style={{ fontSize: 18, fontWeight: "700", color: TEXT, marginBottom: 8 }}>
                        Create report
                      </div>
                    </DialogTitle>
                    <DialogDescription>
                      <div style={{ fontSize: 13, color: MUTED, marginBottom: 20 }}>
                        DialogPortal + DialogBackdrop + DialogPopup + DialogClose
                      </div>
                    </DialogDescription>
                    <DialogClose>
                      <Button style={BUTTON_BASE}>Close</Button>
                    </DialogClose>
                  </DialogPopup>
                </DialogPortal>
              </Dialog>
            </div>
          </div>

          {/* Metrics */}
          <div style={{ display: "flex", flexDirection: "row", gap: 14 }}>
            <MetricCard title="REVENUE" value="¥128,430" delta="+12.4% vs last week" positive={true} />
            <MetricCard title="ACTIVE USERS" value="9,241" delta="+5.1% vs last week" positive={true} />
            <MetricCard title="ERROR RATE" value="0.02%" delta="-0.08% vs last week" positive={true} />
            <MetricCard title="LATENCY" value="18 ms" delta="+2 ms vs last week" positive={false} />
          </div>

          {/* Content row */}
          <div style={{ display: "flex", flexDirection: "row", gap: 16, flexGrow: 1 }}>
            {/* Controls panel */}
            <div style={{ ...CARD_STYLE, width: 520, display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ fontSize: 14, fontWeight: "700", color: TEXT }}>
                Interactive controls
              </div>

              {/* Button */}
              <div>
                <div style={LABEL_STYLE}>Button</div>
                <div style={{ display: "flex", flexDirection: "row", gap: 10 }}>
                  <Button onClick={() => setClicks(clicks + 1)} style={{ ...BUTTON_BASE, width: 116 }}>
                    {`Count: ${clicks}`}
                  </Button>
                  <Button
                    style={{ ...BUTTON_BASE, backgroundColor: PANEL_ALT, color: TEXT }}
                    onClick={() => setClicks(0)}
                  >
                    Reset
                  </Button>
                  <Button
                    disabled={true}
                    style={{ ...BUTTON_BASE, backgroundColor: PANEL_ALT, color: MUTED, opacity: 0.6 }}
                  >
                    Disabled
                  </Button>
                </div>
              </div>

              {/* Select */}
              <div>
                <div style={LABEL_STYLE}>Select · {region}</div>
                <Select
                  defaultValue="us-east"
                  onValueChange={(value: string) => setRegion(value)}
                >
                  <SelectTrigger
                    style={{
                      width: 260,
                      padding: 10,
                      paddingLeft: 12,
                      backgroundColor: PANEL_ALT,
                      color: TEXT,
                      borderWidth: 1,
                      borderColor: BORDER,
                      borderRadius: 8,
                      fontSize: 13,
                    }}
                  >
                    <SelectValue placeholder="Pick a region" />
                  </SelectTrigger>
                  <SelectContent
                    style={{
                      backgroundColor: PANEL_ALT,
                      borderWidth: 1,
                      borderColor: BORDER,
                      borderRadius: 8,
                      padding: 6,
                    }}
                  >
                    <SelectScrollUpButton />
                    <SelectGroup>
                      <SelectLabel>
                        <div style={{ fontSize: 11, color: MUTED, padding: 6 }}>Americas</div>
                      </SelectLabel>
                      <SelectItem value="us-east">
                        <div style={{ padding: 6, color: TEXT, fontSize: 13 }}>US East</div>
                      </SelectItem>
                      <SelectItem value="us-west">
                        <div style={{ padding: 6, color: TEXT, fontSize: 13 }}>US West</div>
                      </SelectItem>
                    </SelectGroup>
                    <SelectSeparator />
                    <SelectGroup>
                      <SelectLabel>
                        <div style={{ fontSize: 11, color: MUTED, padding: 6 }}>Asia Pacific</div>
                      </SelectLabel>
                      <SelectItem value="ap-southeast">
                        <div style={{ padding: 6, color: TEXT, fontSize: 13 }}>Singapore</div>
                      </SelectItem>
                      <SelectItem value="ap-northeast">
                        <div style={{ padding: 6, color: TEXT, fontSize: 13 }}>Tokyo</div>
                      </SelectItem>
                    </SelectGroup>
                    <SelectScrollDownButton />
                  </SelectContent>
                </Select>
              </div>

              {/* Combobox */}
              <div>
                <div style={LABEL_STYLE}>Combobox · {selectedCombo}</div>
                <Combobox
                  items={["Alpha", "Beta", "Gamma", "Delta", "Epsilon"]}
                  onValueChange={(value: string | string[] | null) => {
                    if (typeof value === "string") setSelectedCombo(value)
                    else if (value === null) setSelectedCombo("")
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "row", gap: 8, alignItems: "center" }}>
                    <ComboboxInput
                      placeholder="Search..."
                      style={{
                        width: 220,
                        padding: 10,
                        paddingLeft: 12,
                        backgroundColor: PANEL_ALT,
                        color: TEXT,
                        borderWidth: 1,
                        borderColor: BORDER,
                        borderRadius: 8,
                        fontSize: 13,
                      }}
                    />
                    <ComboboxTrigger>
                      <Button style={{ ...BUTTON_BASE, backgroundColor: PANEL_ALT, color: MUTED }}>
                        <ComboboxValue placeholder="All" />
                      </Button>
                    </ComboboxTrigger>
                  </div>
                  <ComboboxContent
                    style={{
                      backgroundColor: PANEL_ALT,
                      borderWidth: 1,
                      borderColor: BORDER,
                      borderRadius: 8,
                      padding: 6,
                    }}
                  >
                    <ComboboxEmpty>
                      <div style={{ padding: 8, fontSize: 12, color: MUTED }}>No matches</div>
                    </ComboboxEmpty>
                    <ComboboxGroup>
                      <ComboboxLabel>
                        <div style={{ fontSize: 11, color: MUTED, padding: 6 }}>Options</div>
                      </ComboboxLabel>
                      <ComboboxList>
                        {(item: string) => (
                          <ComboboxItem value={item}>
                            <div style={{ padding: 6, fontSize: 13, color: TEXT }}>{item}</div>
                          </ComboboxItem>
                        )}
                      </ComboboxList>
                      <ComboboxSeparator />
                    </ComboboxGroup>
                  </ComboboxContent>
                </Combobox>
              </div>

              {/* AnimatePresence + motion.div */}
              <div>
                <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <div style={LABEL_STYLE}>AnimatePresence + motion.div</div>
                  <Button
                    style={{ ...BUTTON_BASE, padding: 6, paddingLeft: 12, paddingRight: 12, fontSize: 12 }}
                    onClick={() => setShowHighlight(!highlight)}
                  >
                    Toggle
                  </Button>
                </div>
                <AnimatePresence initial={true}>
                  {highlight ? (
                    <motion.div
                      key="notice"
                      initial={{ opacity: 0, height: 32 }}
                      animate={{ opacity: 1, height: 44 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      style={{
                        backgroundColor: "#1d2a42",
                        borderWidth: 1,
                        borderColor: ACCENT,
                        borderRadius: 8,
                        padding: 10,
                        paddingLeft: 14,
                        color: TEXT,
                        fontSize: 12,
                      }}
                    >
                      Motion notice · native GPUI animation
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>

            {/* Right panel */}
            <div style={{ ...CARD_STYLE, flexGrow: 1, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 14, fontWeight: "700", color: TEXT }}>Activity</div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  height: 180,
                  overflow: "scroll",
                  backgroundColor: "#111827",
                  borderRadius: 8,
                  padding: 10,
                }}
              >
                {Array.from({ length: 16 }, (_, i) => (
                  <div
                    key={`activity-${i}`}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      backgroundColor: PANEL_ALT,
                      borderRadius: 6,
                      padding: 8,
                    }}
                  >
                    <div style={{ fontSize: 11, color: ACCENT, marginBottom: 2 }}>{`EVENT ${i + 1}`}</div>
                    <div style={{ fontSize: 12, color: TEXT }}>{`overflow: scroll row · wheel to pan`}</div>
                  </div>
                ))}
              </div>
              <div style={{ ...CARD_STYLE, backgroundColor: PANEL_ALT, padding: 12 }}>
                <div style={{ fontSize: 12, color: GREEN, marginBottom: 4 }}>DEPLOYED</div>
                <div style={{ fontSize: 13, color: TEXT }}>scriptc build · 9988/9988 static</div>
              </div>
              <div style={{ ...CARD_STYLE, backgroundColor: PANEL_ALT, padding: 12 }}>
                <div style={{ fontSize: 12, color: ACCENT, marginBottom: 4 }}>CONTEXT</div>
                <div style={{ fontSize: 13, color: TEXT }}>Provider values shared by id table</div>
              </div>
              <div style={{ ...CARD_STYLE, backgroundColor: PANEL_ALT, padding: 12 }}>
                <div style={{ fontSize: 12, color: AMBER, marginBottom: 4 }}>FORWARD REF</div>
                <div style={{ fontSize: 13, color: TEXT }}>Callable function with official members</div>
              </div>
              <FloatingLayer
                side="bottom"
                align="start"
                style={{
                  backgroundColor: "#1d2a42",
                  borderWidth: 1,
                  borderColor: BORDER,
                  borderRadius: 8,
                  padding: 10,
                  color: MUTED,
                  fontSize: 11,
                }}
              >
                FloatingLayer · anchored overlay
              </FloatingLayer>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}

render(<Dashboard />, { title: "PAN Dashboard", width: 1200, height: 820 })
