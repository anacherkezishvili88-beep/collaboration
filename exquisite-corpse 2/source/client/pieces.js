// Settings for each part of the body.
// x and y are the center of that part's spot on the board (the board is 400 x 640),
// width and height are the size of the box the picture fits inside,
// and count is how many pictures are in that part's images folder.
export let parts = {
  face: {
    label: "Face",
    folder: "faces",
    file: "face",
    count: 8,
    x: 200,
    y: 100,
    width: 150,
    height: 170,
  },
  body: {
    label: "Body",
    folder: "bodies",
    file: "body",
    count: 9,
    x: 200,
    y: 285,
    width: 240,
    height: 200,
  },
  legs: {
    label: "Legs",
    folder: "legs",
    file: "legs",
    count: 6,
    x: 200,
    y: 510,
    width: 200,
    height: 250,
  },
};

// The order the parts go in, from top to bottom
export let partOrder = ["face", "body", "legs"];

// Get the URL for a picture, like images/faces/face-3.jpg
// BASE_URL makes this work locally and on GitHub Pages
export function getImageURL(part, choice) {
  let info = parts[part];
  return `${import.meta.env.BASE_URL}images/${info.folder}/${info.file}-${choice}.jpg`;
}

// Get a list of the choice numbers for a part, like [1, 2, 3, ...]
export function getChoices(part) {
  let choices = [];

  for (let i = 1; i <= parts[part].count; i++) {
    choices.push(i);
  }

  return choices;
}
