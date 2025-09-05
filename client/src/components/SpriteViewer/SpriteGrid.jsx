import React from 'react';
import './SpriteViewer.css';

function SpriteGrid({ instructions15, isEditing, onPixelClick }) {
  // Build an 8 (rows) x 15 (cols) display, rotated 90° CCW from original
  const grid = React.useMemo(() => {
    const g = Array.from({ length: 8 }, () => Array(15).fill('0'));
    for (let row = 0; row < 15; row++) {
      const byte = (instructions15?.[row] ?? 0) & 0xFF;
      const bits = byte.toString(2).padStart(8, '0'); // MSB-first
      for (let col = 0; col < 8; col++) {
        // CCW mapping: displayRow = 7 - col, displayCol = row
        g[7 - col][row] = bits[col];
      }
    }
    return g;
  }, [instructions15]);

  return (
    <div className="sprite-grid">
      {grid.map((r, displayRow) => (
        <div key={displayRow} className="sprite-row">
          {r.map((b, displayCol) => (
            <div
              key={displayCol}
              className={`pixel ${b === '1' ? 'on' : 'off'} ${isEditing ? 'editable' : ''}`}
              onClick={
                isEditing && onPixelClick
                  ? () => onPixelClick(displayRow, displayCol)
                  : undefined
              }
              role={isEditing ? 'button' : undefined}
              aria-label={isEditing ? `toggle pixel r${displayRow} c${displayCol}` : undefined}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export default SpriteGrid;
