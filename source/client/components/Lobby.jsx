import { useState } from "react";

import { makeRoomCode } from "../utils.js";

// The first screen: start a new game or join one with a code
export default function Lobby({ onJoin }) {
  let [code, setCode] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (code.trim() !== "") {
      onJoin(code.trim().toUpperCase());
    }
  }

  return (
    <section className="panel lobby">
      <p>
        Two players build one strange person together. One picks a face, the other picks a body,
        then the first picks the legs. You can watch each other move, but you won't see what the
        other person picked until the very end.
      </p>

      <button className="primary" onClick={() => onJoin(makeRoomCode())}>
        Start a new game
      </button>

      <form onSubmit={handleSubmit}>
        <input
          value={code}
          placeholder="Room code"
          maxLength="8"
          onChange={(event) => setCode(event.target.value)}
        />
        <button>Join</button>
      </form>
    </section>
  );
}
