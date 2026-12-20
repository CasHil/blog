// Inside the post's embedded deck (a frame) the post has its own buttons, so Slidev's nav and its
// strip go (styles/index.css). The class is set before the deck draws, so the embed never jumps.
export default function inFrame() {
  if (window.self !== window.top) document.documentElement.classList.add('in-frame')
}
