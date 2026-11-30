// Turn a mouse/touch position on the screen into a position on the SVG board
export function toBoardPoint(svg, event) {
  let point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;

  return point.matrixTransform(svg.getScreenCTM().inverse());
}

// Keep a number between a min and a max
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// Make a random 5 letter room code (no confusing letters like O/0 or I/1)
export function makeRoomCode() {
  let letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";

  for (let i = 0; i < 5; i++) {
    code += letters[Math.floor(Math.random() * letters.length)];
  }

  return code;
}

// Read the room code from the URL, like ?room=ABCDE
export function getRoomFromURL() {
  let params = new URLSearchParams(window.location.search);
  return params.get("room");
}

// Put the room code in the URL so it can be shared
export function setRoomInURL(code) {
  let url = new URL(window.location.href);
  url.searchParams.set("room", code);
  window.history.replaceState(null, "", url);
}
