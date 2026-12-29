// Keyboard and mouse: aim with the mouse, fine-tune with keys, throw with
// SPACE or the button, sweep by holding SPACE or the mouse button.
import { SHEET } from "./config.js";

export function attachInput(canvas, game) {
  const pos = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (SHEET.width / rect.width),
      y: (event.clientY - rect.top) * (SHEET.height / rect.height),
    };
  };

  canvas.addEventListener("mousemove", (event) => {
    const p = pos(event);
    game.aimAt(p.x, p.y);
  });
  canvas.addEventListener("mousedown", () => game.setSweepHeld(true));
  window.addEventListener("mouseup", () => game.setSweepHeld(false));
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    game.adjustWeight(event.deltaY > 0 ? -3 : 3);
  }, { passive: false });

  window.addEventListener("keydown", (event) => {
    if (event.repeat && event.code !== "Space") return;
    switch (event.code) {
      case "ArrowLeft": game.adjustAim(-0.004); event.preventDefault(); break;
      case "ArrowRight": game.adjustAim(0.004); event.preventDefault(); break;
      case "ArrowUp": game.adjustWeight(3); event.preventDefault(); break;
      case "ArrowDown": game.adjustWeight(-3); event.preventDefault(); break;
      case "KeyQ": game.setCurl(-1); break;
      case "KeyE": game.setCurl(1); break;
      case "Digit1": game.callShotType("guard"); break;
      case "Digit2": game.callShotType("draw"); break;
      case "Digit3": game.callShotType("takeout"); break;
      case "Space":
        event.preventDefault();
        if (!event.repeat) game.spacePressed();
        game.setSweepHeld(true);
        break;
    }
  });
  window.addEventListener("keyup", (event) => {
    if (event.code === "Space") game.setSweepHeld(false);
  });
}
