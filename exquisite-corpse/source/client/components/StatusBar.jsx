import { parts, partOrder } from "../pieces.js";

// Shows the three steps (face, body, legs) and who did or is doing each one
export default function StatusBar({ player, turn, placed, revealed }) {
  return (
    <ol className="status-bar">
      {partOrder.map((part) => {
        let className = "step";
        let detail = "";

        if (placed[part] !== undefined) {
          className = "step done";
          detail = placed[part].player === player ? "by you" : "by partner";
        } else if (turn?.part === part && revealed === null) {
          className = "step current";
          detail = turn.player === player ? "you're up" : "partner's up";
        }

        return (
          <li key={part} className={className}>
            <strong>{parts[part].label}</strong>
            <span>{detail}</span>
          </li>
        );
      })}
    </ol>
  );
}
