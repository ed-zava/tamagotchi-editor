import React from 'react';
import SpriteGrid from './SpriteGrid';
import './SpriteViewer.css';

function SpritePane({
  label,
  index,
  setIndex,
  sprites,
  isEditing,
  isSaving,
  placeHeaderBelow = false,
  onPixelClick, // (displayRow, displayCol) for current sprite index
}) {
  const sprite = sprites[index] || null;
  const rows = sprite?.instructions?.slice(0, 15) ?? [];

  const handleChange = (e) => setIndex(parseInt(e.target.value, 10));

  const header = (
    <div className="pane-header">
      <label className="pane-title">{label}</label>
      <select
        className="sprite-select"
        value={index}
        onChange={handleChange}
        disabled={isEditing || isSaving}
      >
        {sprites.map((s, i) => (
          <option key={i} value={i}>
            {`${i.toString().padStart(2, '0')} — ${s.name}`}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <>
      {!placeHeaderBelow && header}

      {rows.length === 15 ? (
        <SpriteGrid
          instructions15={rows}
          isEditing={isEditing}
          onPixelClick={(r, c) => onPixelClick?.(index, r, c)}
        />
      ) : (
        <div className="placeholder">No sprite</div>
      )}

      {placeHeaderBelow && <div style={{ marginTop: 8 }}>{header}</div>}
    </>
  );
}

export default SpritePane;
