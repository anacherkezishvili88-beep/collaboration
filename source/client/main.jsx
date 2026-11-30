// Exquisite Corpse: a two-player collage game with React and Web Sockets
import { createRoot } from "react-dom/client";

import { useState, useEffect } from "react";

import Board from "./components/Board.jsx";
import Lobby from "./components/Lobby.jsx";
import Picker from "./components/Picker.jsx";
import RansomTitle from "./components/RansomTitle.jsx";
import StatusBar from "./components/StatusBar.jsx";
import { parts } from "./pieces.js";
import { clamp, getRoomFromURL, setRoomInURL } from "./utils.js";

let serverURL;

if (import.meta.env.DEV) {
  serverURL = "ws://127.0.0.1:3000/";
} else {
  // REPLACE THIS WITH THE URL YOU GET FROM RENDER (with wss:// instead of https://)
  serverURL = "wss://collaboration-1.onrender.com/";
}

let root = createRoot(document.getElementById("app"));

root.render(<App />);

// Component for defining the app
function App() {
  let [socket, setSocket] = useState(null);

  // Stores whether the socket is connecting or connected
  let [state, setState] = useState("disconnected");

  // The room code from the URL (or null if we haven't picked one yet)
  let [room, setRoom] = useState(getRoomFromURL());

  // Which screen to show: lobby, waiting, full, playing, or reveal
  let [screen, setScreen] = useState("lobby");

  // Are we player 1 or player 2?
  let [player, setPlayer] = useState(null);

  // Whose turn it is and which part they're picking, like { part: "body", player: 2 }
  let [turn, setTurn] = useState(null);

  // Where each placed piece is, like { face: { player, x, y, scale } }
  let [placed, setPlaced] = useState({});

  // Which pictures WE picked (the server doesn't tell us our partner's)
  let [myChoices, setMyChoices] = useState({});

  // The piece we're moving on our turn: { choice, x, y, scale }
  let [activePiece, setActivePiece] = useState(null);

  // The hidden piece (paper scrap) our partner is moving on their turn
  let [partnerActive, setPartnerActive] = useState(null);

  // Our partner's cursor position on the board
  let [partnerCursor, setPartnerCursor] = useState(null);

  // Every piece with its picture, sent by the server at the end
  let [revealed, setRevealed] = useState(null);

  // A short message, like when the partner leaves
  let [notice, setNotice] = useState(null);

  // Connect to the server once when the page loads
  useEffect(() => {
    let newSocket = new WebSocket(serverURL);

    setSocket(newSocket);
    setState("connecting");

    newSocket.addEventListener("open", () => {
      setState("connected");
    });

    newSocket.addEventListener("message", (event) => {
      // All of our messages are JSON
      let data = JSON.parse(event.data);
      handleMessage(data);
    });

    newSocket.addEventListener("close", () => {
      setState("disconnected");
    });
  }, []);

  // Once we're connected and have a room code, join that room
  useEffect(() => {
    if (state === "connected" && room !== null) {
      sendMessage({ type: "join", room });
    }
  }, [state, room]);

  // When the turn changes, get a new piece ready if it's our turn
  useEffect(() => {
    if (turn !== null && turn.player === player) {
      let zone = parts[turn.part];
      setActivePiece({ choice: null, x: zone.x, y: zone.y, scale: 1 });
    } else {
      setActivePiece(null);
    }

    setPartnerActive(null);
  }, [turn, player]);

  // Respond to each type of message from the server
  function handleMessage(data) {
    if (data.type === "waiting") {
      setPlayer(data.player);
      setScreen("waiting");
    }

    if (data.type === "full") {
      setScreen("full");
    }

    if (data.type === "start") {
      // A new game: clear everything from the last one
      setPlayer(data.player);
      setPlaced({});
      setMyChoices({});
      setRevealed(null);
      setNotice(null);
      setScreen("playing");
    }

    if (data.type === "turn") {
      setTurn({ part: data.part, player: data.player });
    }

    if (data.type === "move") {
      // Count swaps so the white block can wiggle when they change pictures
      setPartnerActive((previous) => ({
        part: data.part,
        x: data.x,
        y: data.y,
        scale: data.scale,
        swaps: (previous?.swaps ?? 0) + (data.swap ? 1 : 0),
      }));
    }

    if (data.type === "cursor") {
      setPartnerCursor({ x: data.x, y: data.y });
    }

    if (data.type === "placed") {
      setPlaced((previous) => ({
        ...previous,
        [data.part]: { player: data.player, x: data.x, y: data.y, scale: data.scale },
      }));
    }

    if (data.type === "reveal") {
      setRevealed(data.pieces);
      setTurn(null);
      setScreen("reveal");
    }

    if (data.type === "partner-left") {
      setTurn(null);
      setPlaced({});
      setRevealed(null);
      setPartnerCursor(null);
      setNotice("Your partner left. The game will restart when someone joins.");
      setScreen("waiting");
    }
  }

  // Send a message to the server as JSON
  function sendMessage(message) {
    if (socket !== null && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }

  // Update our piece and tell our partner where it is (but not what it is)
  function updatePiece(changes, swap = false) {
    let piece = { ...activePiece, ...changes };

    setActivePiece(piece);
    sendMessage({ type: "move", x: piece.x, y: piece.y, scale: piece.scale, swap });
  }

  function handleJoin(code) {
    setRoomInURL(code);
    setRoom(code);
  }

  function handleChoose(choice) {
    updatePiece({ choice }, true);
  }

  function handleMovePiece(x, y) {
    updatePiece({ x: clamp(x, 0, 400), y: clamp(y, 0, 640) });
  }

  function handleScale(scale) {
    updatePiece({ scale });
  }

  function handleCursor(x, y) {
    sendMessage({ type: "cursor", x, y });
  }

  function handlePlace() {
    setMyChoices((previous) => ({ ...previous, [turn.part]: activePiece.choice }));
    sendMessage({ type: "place", ...activePiece });
    setActivePiece(null);
  }

  function handleRestart() {
    sendMessage({ type: "restart" });
  }

  let isMyTurn = turn !== null && turn.player === player;

  return (
    <div className={`layout player-${player ?? 1}`}>
      <header>
        <RansomTitle text="Exquisite Corpse" />
        <p className={`connection ${state}`}>
          Server is {state}.
          {state === "connecting" && " (The free server can take up to a minute to wake up.)"}
        </p>
      </header>

      {room === null ? (
        <Lobby onJoin={handleJoin} />
      ) : (
        <main>
          <Board
            player={player}
            turn={turn}
            placed={placed}
            myChoices={myChoices}
            activePiece={activePiece}
            partnerActive={partnerActive}
            partnerCursor={partnerCursor}
            revealed={revealed}
            onMovePiece={handleMovePiece}
            onCursor={handleCursor}
          />

          <section className="panel">
            <p className="room">
              Room <strong>{room}</strong>
              {player !== null && <span className="you-badge">You are player {player}</span>}
            </p>

            {notice !== null && <p className="notice">{notice}</p>}

            {screen === "waiting" && <WaitingPanel />}

            {screen === "full" && (
              <p>This room already has two players. Go back and start a new game.</p>
            )}

            {(screen === "playing" || screen === "reveal") && (
              <StatusBar player={player} turn={turn} placed={placed} revealed={revealed} />
            )}

            {screen === "playing" && isMyTurn && activePiece !== null && (
              <Picker
                part={turn.part}
                activePiece={activePiece}
                onChoose={handleChoose}
                onScale={handleScale}
                onPlace={handlePlace}
              />
            )}

            {screen === "playing" && turn !== null && !isMyTurn && (
              <div className="watching">
                <h2>Your partner is picking the {parts[turn.part].label.toLowerCase()}</h2>
                <p>
                  Watch the paper scrap. You can see where they put it, but not what it is,
                  until the end.
                </p>
              </div>
            )}

            {screen === "reveal" && (
              <div className="reveal">
                <h2>Here's who you made together!</h2>
                <button className="primary" onClick={handleRestart}>
                  Play again
                </button>
              </div>
            )}
          </section>
        </main>
      )}
    </div>
  );
}

// Shown while we wait for a second player to join
function WaitingPanel() {
  let [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  }

  return (
    <div className="waiting">
      <h2>Waiting for a partner…</h2>
      <p>Send this link to the person you want to play with:</p>
      <input readOnly value={window.location.href} onFocus={(event) => event.target.select()} />
      <button onClick={copyLink}>{copied ? "Copied!" : "Copy link"}</button>
    </div>
  );
}
