// The title, made to look like letters cut out of different magazines.
// Each letter gets one of five "cut" styles, picked in order.
export default function RansomTitle({ text }) {
  return (
    <h1 className="ransom-title" aria-label={text}>
      {text.split(" ").map((word, wordIndex) => (
        <span key={wordIndex} className="ransom-word" aria-hidden="true">
          {word.split("").map((letter, letterIndex) => (
            <span key={letterIndex} className={`cut cut-${(wordIndex * 3 + letterIndex) % 5}`}>
              {letter}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}
