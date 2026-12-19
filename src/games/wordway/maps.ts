type Board = { name: string; walls: number[]; color: string };

const width = 13;
const height = 7;
const lastCell = width * height - 1;

function board(name: string, color: string, rows: string[]): Board {
  const walls: number[] = [];
  for (const [cell, tile] of [...rows.join("")].entries()) {
    if (tile === "#") walls.push(cell);
  }
  return { name, walls, color };
}

export const maps = [
  board("Ticket Plaza", "#ee8eb2", [
    ".............",
    "..##.....##..",
    "..#...#...#..",
    "......#......",
    "..#...#...#..",
    "..##.....##..",
    ".............",
  ]),
  board("Lantern Walk", "#ffbf73", [
    "....#........",
    "....#...#....",
    ".##.....#....",
    ".....#.....#.",
    ".....#..##.#.",
    "..#..........",
    "..#..........",
  ]),
  board("Mirror Garden", "#90ddc8", [
    "......#......",
    ".###.....###.",
    ".#.........#.",
    ".....#.#.....",
    ".#.........#.",
    ".###.....###.",
    "......#......",
  ]),
  board("Paper Arcade", "#ab9bfa", [
    "...#.....#...",
    "...#.....#...",
    ".....#.#.....",
    ".##..#.#..##.",
    ".....#.#.....",
    "...#.....#...",
    "...#.....#...",
  ]),
  board("Comet Court", "#87cbfa", [
    "..........#..",
    "..##.....##..",
    "....##.......",
    ".......###...",
    "..#..........",
    "..###....#...",
    ".........#...",
  ]),
  board("Moonwheel", "#e799ed", [
    ".............",
    ".....###.....",
    "...#.....#...",
    "...#..#..#...",
    "...#.....#...",
    ".....###.....",
    ".............",
  ]),
];

export function defaults(_turn: number, start: number): number {
  // Every board reserves opposite corners, 18 Manhattan steps apart.
  const fromFirst = (start % width) + Math.floor(start / width);
  return fromFirst <= (width + height - 2) / 2 ? lastCell : 0;
}
