import { parts, getChoices, getImageURL } from "../pieces.js";

// The panel where the current player picks, resizes, and places their piece
export default function Picker({ part, activePiece, onChoose, onScale, onPlace }) {
  let info = parts[part];

  return (
    <div className="picker">
      <h2>Your turn: choose the {info.label.toLowerCase()}</h2>
      <p>Choose a picture, then drag it on the board to line it up with the body.</p>

      <div className="choices">
        {getChoices(part).map((choice) => (
          <button
            key={choice}
            className={activePiece.choice === choice ? "choice selected" : "choice"}
            onClick={() => onChoose(choice)}
          >
            <img src={getImageURL(part, choice)} alt={`${info.label} ${choice}`} />
          </button>
        ))}
      </div>

      <label className="size">
        Size
        <input
          type="range"
          min="0.6"
          max="1.4"
          step="0.05"
          value={activePiece.scale}
          disabled={activePiece.choice === null}
          onChange={(event) => onScale(Number(event.target.value))}
        />
      </label>

      <button className="primary" disabled={activePiece.choice === null} onClick={onPlace}>
        Place {info.label.toLowerCase()}
      </button>
    </div>
  );
}
