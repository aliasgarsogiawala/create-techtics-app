import { styleText } from "node:util";

// One entry per letter so the rows always line up.
const LETTERS = {
  T: ["████████╗", "╚══██╔══╝", "   ██║   ", "   ██║   ", "   ██║   ", "   ╚═╝   "],
  E: ["███████╗", "██╔════╝", "█████╗  ", "██╔══╝  ", "███████╗", "╚══════╝"],
  C: [" ██████╗", "██╔════╝", "██║     ", "██║     ", "╚██████╗", " ╚═════╝"],
  H: ["██╗  ██╗", "██║  ██║", "███████║", "██╔══██║", "██║  ██║", "╚═╝  ╚═╝"],
  I: ["██╗", "██║", "██║", "██║", "██║", "╚═╝"],
  S: ["███████╗", "██╔════╝", "███████╗", "╚════██║", "███████║", "╚══════╝"],
};

const art = [0, 1, 2, 3, 4, 5].map((row) =>
  [..."TECHTICS"].map((letter) => LETTERS[letter][row]).join(""),
);

/** The logo, or plain text when the terminal is too narrow for it. */
export function banner(columns = process.stdout.columns || 80) {
  const width = art[0].length;
  const lines = columns > width + 2 ? art : ["TECHTICS"];
  return `\n${lines.map((line) => `  ${styleText("cyan", line)}`).join("\n")}\n`;
}
