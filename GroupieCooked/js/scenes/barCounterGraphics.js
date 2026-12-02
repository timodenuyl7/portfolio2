export function drawBarTile(graphics, x, y, neighbors) {
  graphics.fillStyle(0x91683f);
  graphics.fillRect(x - 32, y - 25, 64, 50);

  graphics.fillStyle(0x563925);
  if (!neighbors.west) graphics.fillRect(x - 32, y - 25, 6, 34);
  if (!neighbors.east) graphics.fillRect(x + 26, y - 25, 6, 34);
  if (!neighbors.south) {
    graphics.fillStyle(0x39271d);
    graphics.fillRect(x - 32, y + 9, 64, 16);
    graphics.fillStyle(0x805a39);
    graphics.fillRect(x - 32, y + 11, 64, 11);
    graphics.fillStyle(0x9a7049);
    graphics.fillRect(x - 32, y + 9, 64, 2);
    graphics.fillStyle(0x4c3222);
    graphics.fillRect(x - 32, y + 22, 64, 3);
    graphics.fillStyle(0x493122);
    graphics.fillRect(x - 32, y + 25, 64, 7);
    graphics.fillStyle(0x805a39);
    graphics.fillRect(x - 26, y + 26, 52, 4);
    graphics.lineStyle(1, 0xc2955a, 0.75);
    graphics.strokeRect(x - 26, y + 26, 52, 4);
    graphics.fillStyle(0xc2955a);
    graphics.fillCircle(x - 25, y + 16, 1.4);
    graphics.fillCircle(x + 25, y + 16, 1.4);
  }

  graphics.lineStyle(2, 0xc2955a, 0.95);
  if (!neighbors.north) graphics.lineBetween(x - 32, y - 25, x + 32, y - 25);
  if (!neighbors.east) graphics.lineBetween(x + 32, y - 25, x + 32, y + 25);
  if (!neighbors.south) graphics.lineBetween(x - 32, y + 25, x + 32, y + 25);
  if (!neighbors.west) graphics.lineBetween(x - 32, y - 25, x - 32, y + 25);

  graphics.lineStyle(1, 0xd2a76b, 0.8);
  if (!neighbors.north) graphics.lineBetween(x - 26, y - 21, x + 26, y - 21);
  if (!neighbors.south) graphics.lineBetween(x - 27, y + 9, x + 27, y + 9);
  if (!neighbors.south) graphics.lineBetween(x - 29, y + 22, x + 29, y + 22);
}
