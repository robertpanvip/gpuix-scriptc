import { createSignal } from "solid-js"
import {
  AnimatePresence,
  Button,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxTrigger,
  ComboboxValue,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogPopup,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  FloatingLayer,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  motion,
  render,
} from "@ts-pan/solid"

const BG = "#11111b"
const PANEL = "#1e1e2e"
const TEXT = "#cdd6f4"
const MUTED = "#9399b2"
const ACCENT = "#89b4fa"

const BUTTON = {
  height: 36,
  padding: 14,
  backgroundColor: PANEL,
  color: TEXT,
  borderRadius: 8,
  cursor: "pointer" as const,
}

function App() {
  const [clicks, setClicks] = createSignal(0)
  const [region, setRegion] = createSignal("us-east")
  const [query, setQuery] = createSignal("")
  const [notice, setNotice] = createSignal(true)

  return (
    <TooltipProvider delayDuration={100}>
      <div style={{
        display: "flex",
        flexDirection: "column",
        gap: 18,
        width: "100%",
        height: "100%",
        padding: 28,
        backgroundColor: BG,
      }}>
        <text style={{ fontSize: 22, color: TEXT }}>Solid 2.0 Component Kit</text>
        <text style={{ fontSize: 13, color: MUTED }}>
          Button · Select · Combobox · Dialog · Tooltip · Floating · Motion
        </text>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Button style={BUTTON} onClick={() => setClicks(clicks() + 1)}>
            <text>Click me</text>
          </Button>
          <text style={{ fontSize: 14, color: ACCENT }}>count: {clicks()}</text>

          <Tooltip>
            <TooltipTrigger asChild={true}>
              <Button style={BUTTON}>
                <text>Hover for tooltip</text>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={8}>
              <text style={{ fontSize: 12, color: TEXT }}>Solid 2.0 tooltip</text>
            </TooltipContent>
          </Tooltip>

          <Dialog>
            <DialogTrigger asChild={true}>
              <Button style={BUTTON}>
                <text>Open dialog</text>
              </Button>
            </DialogTrigger>
            <DialogPortal>
              <DialogBackdrop style={{ backgroundColor: "#00000066" }} />
              <DialogPopup style={{ width: 360, backgroundColor: PANEL, padding: 20, borderRadius: 12 }}>
                <DialogTitle>
                  <text style={{ fontSize: 16, color: TEXT }}>Dialog title</text>
                </DialogTitle>
                <text style={{ fontSize: 13, color: MUTED }}>Escape closes this layer.</text>
                <DialogClose asChild={true}>
                  <Button style={BUTTON}>
                    <text>Close</text>
                  </Button>
                </DialogClose>
              </DialogPopup>
            </DialogPortal>
          </Dialog>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Select value={region()} onValueChange={setRegion}>
            <SelectTrigger style={{ ...BUTTON, width: 180 }}>
              <text>{`Region: ${region()}`}</text>
            </SelectTrigger>
            <SelectContent style={{ width: 180, backgroundColor: PANEL, padding: 6, borderRadius: 8 }}>
              <SelectItem value="us-east"><text>us-east</text></SelectItem>
              <SelectItem value="us-west"><text>us-west</text></SelectItem>
              <SelectItem value="ap-southeast"><text>ap-southeast</text></SelectItem>
            </SelectContent>
          </Select>

          <Combobox items={["alpha", "beta", "gamma"]} value={query()} onValueChange={(v) => setQuery(Array.isArray(v) ? (v[0] ?? "") : (v ?? ""))}>
            <ComboboxInput
              style={{ ...BUTTON, width: 180 }}
              placeholder="Filter..."
            />
            <ComboboxTrigger asChild={true}>
              <Button style={BUTTON}>
                <ComboboxValue placeholder="All" />
              </Button>
            </ComboboxTrigger>
            <ComboboxContent style={{ width: 180, backgroundColor: PANEL, padding: 6, borderRadius: 8 }}>
              <ComboboxEmpty><text>No match</text></ComboboxEmpty>
              <ComboboxItem value="alpha"><text>alpha</text></ComboboxItem>
              <ComboboxItem value="beta"><text>beta</text></ComboboxItem>
              <ComboboxItem value="gamma"><text>gamma</text></ComboboxItem>
            </ComboboxContent>
          </Combobox>
        </div>

        <FloatingLayer side="bottom" sideOffset={8}>
          <div style={{ backgroundColor: PANEL, padding: 12, borderRadius: 8 }}>
            <text style={{ fontSize: 12, color: MUTED }}>Anchored floating layer</text>
          </div>
        </FloatingLayer>

        <AnimatePresence>
          {notice() ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setNotice(false)}
              style={{ width: 240, height: 36, backgroundColor: PANEL, borderRadius: 8, cursor: "pointer" as const }}
            >
              <text style={{ fontSize: 12, color: TEXT }}>Dismiss motion notice</text>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </TooltipProvider>
  )
}

render(() => <App />, { title: "Solid 2 Dashboard", width: 900, height: 620 })
