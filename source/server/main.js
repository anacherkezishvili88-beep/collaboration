// import the base node js server
import { createServer } from "http";

// Import web socket server constructor
import { WebSocketServer } from "ws";

// Create our HTTP server
let server = createServer();

// Set up a port variable (Render gives us one in process.env.PORT)
let port = process.env.PORT ?? 3000;

// Set up websocket server
let wsServer = new WebSocketServer({ server });

// The order of turns in a game. Player 1 does the face,
// player 2 does the body, then player 1 finishes with the legs.
let turns = [
  { part: "face", player: 1 },
  { part: "body", player: 2 },
  { part: "legs", player: 1 },
];

// All of the game rooms, stored by their room code.
// Each room looks like: { players: [socketA, socketB], turn: 0, pieces: {} }
let rooms = new Map();

// Listen for connections from clients
wsServer.addListener("connection", (socket) => {
  console.log("Received connection");

  // Each connection remembers which room it joined and which player it is
  let roomCode = null;
  let player = null;

  // Set up an event listener for receiving messages
  socket.addListener("message", (rawData) => {
    let data;

    try {
      // All of our messages are JSON
      data = JSON.parse(rawData);
    } catch (error) {
      console.log(error);
      return;
    }

    // A player wants to join a room using a code from the URL
    if (data.type === "join") {
      let code = cleanRoomCode(data.room);

      if (code === "" || roomCode !== null) {
        return;
      }

      // Create the room if it doesn't exist yet
      if (!rooms.has(code)) {
        rooms.set(code, { players: [null, null], turn: 0, pieces: {} });
      }

      let room = rooms.get(code);
      let openSlot = room.players.indexOf(null);

      // Only two players are allowed in a room
      if (openSlot === -1) {
        sendTo(socket, { type: "full" });
        return;
      }

      room.players[openSlot] = socket;
      roomCode = code;
      player = openSlot + 1;

      console.log(`Player ${player} joined room ${code}`);

      // Start the game once both players are here, otherwise wait
      if (room.players.includes(null)) {
        sendTo(socket, { type: "waiting", player });
      } else {
        startGame(room);
      }

      return;
    }

    // Every other message needs the player to be in a room
    let room = rooms.get(roomCode);

    if (room === undefined) {
      return;
    }

    let currentTurn = turns[room.turn];
    let isMyTurn = currentTurn !== undefined && currentTurn.player === player;

    // The player's mouse moved over the board: show it to the partner
    if (data.type === "cursor") {
      sendToPartner(room, socket, {
        type: "cursor",
        x: Number(data.x),
        y: Number(data.y),
      });
    }

    // The player moved, resized, or swapped their hidden piece.
    // We only forward the position and size, never which picture it is!
    if (data.type === "move" && isMyTurn) {
      sendToPartner(room, socket, {
        type: "move",
        part: currentTurn.part,
        x: Number(data.x),
        y: Number(data.y),
        scale: Number(data.scale),
        swap: data.swap === true,
      });
    }

    // The player locked in their piece
    if (data.type === "place" && isMyTurn) {
      let piece = {
        player,
        choice: Number(data.choice),
        x: Number(data.x),
        y: Number(data.y),
        scale: Number(data.scale),
      };

      // The server keeps the secret choice until the end
      room.pieces[currentTurn.part] = piece;

      // Tell both players where it went (but not what it is)
      sendToRoom(room, {
        type: "placed",
        part: currentTurn.part,
        player,
        x: piece.x,
        y: piece.y,
        scale: piece.scale,
      });

      nextTurn(room);
    }

    // After the reveal, either player can start a new round
    if (data.type === "restart" && room.turn >= turns.length) {
      startGame(room);
    }
  });

  // Set up an event listener for determining if a client disconnected
  socket.addListener("close", () => {
    console.log("Client disconnected");

    let room = rooms.get(roomCode);

    if (room === undefined) {
      return;
    }

    // Free up this player's spot
    room.players[player - 1] = null;

    if (room.players.every((other) => other === null)) {
      // Nobody is left, so remove the room
      rooms.delete(roomCode);
    } else {
      // Reset the game and let the remaining player know
      room.turn = 0;
      room.pieces = {};
      sendToRoom(room, { type: "partner-left" });
    }
  });
});

// Start (or restart) a game once two players are in a room
function startGame(room) {
  room.turn = 0;
  room.pieces = {};

  room.players.forEach((socket, index) => {
    sendTo(socket, { type: "start", player: index + 1 });
  });

  sendToRoom(room, { type: "turn", ...turns[0] });
}

// Move to the next turn, or reveal the creature if every part is placed
function nextTurn(room) {
  room.turn = room.turn + 1;

  if (room.turn < turns.length) {
    sendToRoom(room, { type: "turn", ...turns[room.turn] });
  } else {
    sendToRoom(room, { type: "reveal", pieces: room.pieces });
  }
}

// Only allow letters and numbers in a room code
function cleanRoomCode(code) {
  return String(code ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
}

// Send a message to one socket as JSON
function sendTo(socket, message) {
  if (socket !== null && socket.readyState === socket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}

// Send a message to both players in a room
function sendToRoom(room, message) {
  for (let socket of room.players) {
    sendTo(socket, message);
  }
}

// Send a message to the other player in a room
function sendToPartner(room, sender, message) {
  for (let socket of room.players) {
    if (socket !== sender) {
      sendTo(socket, message);
    }
  }
}

// Start the server listening for requests at the port
server.listen(port);

console.log(`Listening on port ${port}`);
