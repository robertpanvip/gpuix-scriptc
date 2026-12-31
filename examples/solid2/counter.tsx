import { createSignal } from "solid-js"
import { render } from "@ts-pan/solid2"

function App() {
  const [count, setCount] = createSignal(0)
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: "100%",
      height: "100%",
      backgroundColor: "#11111b",
    }}>
      <div
        style={{ fontSize: 48, color: "#cdd6f4", cursor: "pointer" }}
        onClick={() => setCount((c) => c + 1)}
      >{count()}</div>
    </div>
  )
}

render(() => <App />, { title: "Solid 2 Counter", width: 800, height: 600 })
