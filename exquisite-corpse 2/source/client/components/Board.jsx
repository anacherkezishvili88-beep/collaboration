import { useRef } from "react";

import { parts, partOrder, getImageURL } from "../pieces.js";
import { toBoardPoint } from "../utils.js";

// The outline of a human body that everyone starts with
let bodyTrace =
  "M 185 160 L 185 190 L 135 198 Q 112 204 108 230 L 92 365 Q 90 380 103 380 " +
  "Q 114 380 116 366 L 132 250 L 140 395 L 148 625 L 190 625 L 197 420 " +
  "L 203 420 L 210 625 L 252 625 L 260 395 L 268 250 L 284 366 Q 286 380 297 380 " +
  "Q 310 380 308 365 L 292 230 Q 288 204 265 198 L 215 190 L 215 160";

// The shared board: the body trace, the pieces, and the partner's cursor
export default function Board({
  player,
  turn,
  placed,
  myChoices,
  activePiece,
  partnerActive,
  partnerCursor,
  revealed,
  onMovePiece,
  onCursor,
}) {
  let svgRef = useRef(null);

  // While dragging, this stores how far the mouse is from the piece's center
  let dragOffset = useRef(null);

  function handlePieceDown(event) {
    let point = toBoardPoint(svgRef.current, event);

    dragOffset.current = {
      x: point.x - activePiece.x,
      y: point.y - activePiece.y,
    };

    // Keep getting move events even if the mouse leaves the piece
    svgRef.current.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event) {
    let point = toBoardPoint(svgRef.current, event);

    // Always share where our cursor is
    onCursor(point.x, point.y);

    // If we're dragging our piece, move it too
    if (dragOffset.current !== null) {
      onMovePiece(point.x - dragOffset.current.x, point.y - dragOffset.current.y);
    }
  }

  function handlePointerUp() {
    dragOffset.current = null;
  }

  return (
    <svg
      ref={svgRef}
      className="board"
      viewBox="0 0 400 640"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* The dashed human body outline */}
      <g className="trace">
        <ellipse cx="200" cy="95" rx="55" ry="68" />
        <path d={bodyTrace} />
      </g>

      {/* A label for each zone, highlighted when it's that zone's turn */}
      {partOrder.map((part) => (
        <text
          key={part}
          className={turn?.part === part && !revealed ? "zone-label current" : "zone-label"}
          x="392"
          y={parts[part].y}
        >
          {parts[part].label}
        </text>
      ))}

      {/* The pieces that are already placed */}
      {partOrder.map((part) => {
        // At the end, everyone sees every piece
        if (revealed !== null && revealed[part] !== undefined) {
          let piece = revealed[part];

          return (
            <PieceImage
              key={part}
              className="revealed"
              part={part}
              choice={piece.choice}
              x={piece.x}
              y={piece.y}
              scale={piece.scale}
            />
          );
        }

        let piece = placed[part];

        if (piece === undefined) {
          return null;
        }

        // We can see our own pieces, but our partner's stay hidden
        if (piece.player === player) {
          return (
            <PieceImage
              key={part}
              part={part}
              choice={myChoices[part]}
              x={piece.x}
              y={piece.y}
              scale={piece.scale}
            />
          );
        }

        return (
          <MysteryBlock key={part} part={part} x={piece.x} y={piece.y} scale={piece.scale} />
        );
      })}

      {/* The piece our partner is moving right now (shown as a white block) */}
      {partnerActive !== null && (
        <MysteryBlock
          className="moving"
          part={partnerActive.part}
          x={partnerActive.x}
          y={partnerActive.y}
          scale={partnerActive.scale}
          swaps={partnerActive.swaps}
        />
      )}

      {/* The piece we're placing right now, which can be dragged */}
      {activePiece !== null && activePiece.choice !== null && (
        <PieceImage
          className="active"
          part={turn.part}
          choice={activePiece.choice}
          x={activePiece.x}
          y={activePiece.y}
          scale={activePiece.scale}
          onPointerDown={handlePieceDown}
        />
      )}

      {/* Our partner's cursor */}
      {partnerCursor !== null && revealed === null && (
        <g className="partner-cursor" transform={`translate(${partnerCursor.x} ${partnerCursor.y})`}>
          <circle r="7" />
          <text x="11" y="4">
            partner
          </text>
        </g>
      )}
    </svg>
  );
}

// One of the pictures, centered on x/y and fit inside its part's box
function PieceImage({ part, choice, x, y, scale, className, onPointerDown }) {
  let { width, height } = parts[part];

  return (
    <g
      className={`piece ${className ?? ""}`}
      transform={`translate(${x} ${y}) scale(${scale})`}
      onPointerDown={onPointerDown}
    >
      <image
        href={getImageURL(part, choice)}
        x={-width / 2}
        y={-height / 2}
        width={width}
        height={height}
        preserveAspectRatio="xMidYMid meet"
      />
      {className === "active" && (
        <rect className="outline" x={-width / 2} y={-height / 2} width={width} height={height} />
      )}
    </g>
  );
}

// A blank white block that hides what the partner picked
function MysteryBlock({ part, x, y, scale, className, swaps }) {
  let { width, height } = parts[part];

  return (
    <g
      className={`mystery ${className ?? ""}`}
      transform={`translate(${x} ${y}) scale(${scale})`}
    >
      {/* The key changes every time the partner swaps pictures,
          which restarts the wiggle animation */}
      <g key={swaps ?? 0} className="wiggle">
        <rect className="scrap" x={-width / 2} y={-height / 2} width={width} height={height} />
        <text y="16">?</text>
        {/* Two strips of masking tape holding the paper down */}
        <rect className="tape" x={-width / 2 - 12} y={-height / 2 - 6} width="48" height="16" transform={`rotate(-30 ${-width / 2 + 12} ${-height / 2 + 2})`} />
        <rect className="tape" x={width / 2 - 36} y={height / 2 - 10} width="48" height="16" transform={`rotate(-30 ${width / 2 - 12} ${height / 2 - 2})`} />
      </g>
    </g>
  );
}
