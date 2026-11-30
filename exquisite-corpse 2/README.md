# Exquisite Corpse

An online version of the surrealist drawing game _exquisite corpse_ for two players. Both players start with the same dashed outline of a human body. Player 1 places a **face**, player 2 places a **body**, and player 1 finishes with the **legs**. You can watch your partner's cursor and see where they drag their piece, but their piece shows up only as a blank paper scrap with a "?" taped over the spot. Nobody sees the whole person until all three parts are placed, and then it's revealed to both players at the same time.

## How it Works

The app has two parts:

- **Client** (`source/client`): a React app built with Vite and published to GitHub Pages. It draws the board as an SVG and sends the player's actions to the server.
- **Server** (`source/server/main.js`): a Node.js Web Socket server (using `ws`) hosted on Render. It keeps track of rooms, whose turn it is, and which pictures were chosen.

Players connect with a room code in the URL (for example `?room=K7QXM`). Each room only allows two players. When it's your turn, you pick a picture, drag it and resize it on the board, then place it. While you're moving it, the server forwards only the **position and size** to your partner, never _which_ picture it is. The server keeps the choices to itself until the last piece is placed, then sends every piece to both players for the reveal.

### Messages

All messages are JSON with a `type`:

| From client | What it does |
| --- | --- |
| `join` | Join a room by code |
| `cursor` | Share your cursor position with your partner |
| `move` | Share where your hidden piece is (and if you swapped pictures) |
| `place` | Lock in your piece for this turn |
| `restart` | Play again after the reveal |

| From server | What it does |
| --- | --- |
| `waiting` / `full` | Waiting for a partner, or the room already has two players |
| `start` / `turn` | A game started / whose turn it is and which part |
| `move` / `cursor` | Your partner's piece or cursor moved |
| `placed` | A piece was placed (position only) |
| `reveal` | Every piece, including the pictures, at the end |
| `partner-left` | Your partner disconnected |

### Files

```
source/
  server/main.js            Web Socket server (rooms, turns, hidden choices)
  client/
    index.html
    main.jsx                The App component: socket connection and game state
    pieces.js               Settings for the face/body/legs parts and image paths
    utils.js                Small helper functions (room codes, board positions)
    style.css
    components/
      Board.jsx             The shared SVG board with the body trace and pieces
      Picker.jsx            Choosing, resizing, and placing your piece
      Lobby.jsx             Start or join a game
      RansomTitle.jsx       The cut-out letter title
      StatusBar.jsx         Shows the three steps and whose turn it is
    public/images/
      faces/face-1.jpg ... face-8.jpg
      bodies/body-1.jpg ... body-9.jpg
      legs/legs-1.jpg ... legs-6.jpg
```

To add more pictures, put them in the right folder with the next number (for example `faces/face-9.jpg`) and update `count` for that part in `pieces.js`.

## Running the App

Install everything:

```bash
npm install
```

This app has two parts: a client and a server. To run both, you'll need two terminals.

In one, run the client with this command:

```bash
npm run client
```

In the other, run the server with this command:

```bash
npm run server
```

To test with two players locally, open the client in two browser windows and use the same room link in both.

## Deploying

- **Server:** deployed to Render as a Web Service with Build Command `npm install` and Start Command `npm start`.
- **Client:** deployed to GitHub Pages by the GitHub Actions workflow in `.github/workflows/deploy.yml`. The Render URL (with `wss://` instead of `https://`) goes in `serverURL` in `source/client/main.jsx`.

## Resources and AI Use

- The project structure, server setup, and Render deployment follow the class [assignment-4-template](https://github.com/PUDT3101C-Fall2026/assignment-4-template) and [server-demo](https://github.com/PUDT3101C-Fall2026/server-demo) repositories.
- **Claude (Anthropic)** helped write the code for this project, including the room and turn logic on the server, the React components, the SVG board and dragging, and the styling. I gave it the assignment, the class repositories, and my images. Example prompt:
  > "make me a website that will be like an online exquisite corpse game where the users will be able to play exquisite corpse with each other. first it'll be one's turn to choose head then the others to choose body and then the first one's again to choose the legs ... the other person sees that somebody moved an item but it's like a whiteish block that doesn't get revealed till the end for both of them. i want there to be a trace of a human body in the beginning"
- Fonts from [Google Fonts](https://fonts.google.com/): Karla, Abril Fatface, Anton, Special Elite, and Bodoni Moda.
- [MDN Web Docs](https://developer.mozilla.org/) for SVG and pointer events.
- The face, body, and leg pictures are images I collected and cropped for this collage project.
