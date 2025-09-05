import React, { useEffect, useState, useMemo } from 'react';
import './SpriteViewer.css';

const SpriteViewer = () => {
  const [sprites, setSprites] = useState([]);
  const [topIndex, setTopIndex] = useState(0);
  const [bottomIndex, setBottomIndex] = useState(1);

  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Editing state
  const [isEditing, setIsEditing] = useState(false);
  const [working, setWorking] = useState(null); // deep copy of sprites while editing

  useEffect(() => {
    fetch('/api/sprites')
      .then(res => res.json())
      .then(data => {
        const list = data?.sprites ?? [];
        setSprites(list);
        if (list.length > 0) setTopIndex(0);
        if (list.length > 1) setBottomIndex(1);
      })
      .catch(() => setSprites([]));
  }, []);

  // Source of truth for rendering (original vs working copy)
  const viewSprites = isEditing && working ? working : sprites;

  // 90° counter-clockwise rotation renderer with click handler hook
  const renderRotatedSprite = (instructions15, onPixelClick) => {
    const grid = Array.from({ length: 8 }, () => Array(15).fill('0'));

    for (let row = 0; row < 15; row++) {
      const byte = (instructions15[row] ?? 0) & 0xFF;
      const bits = byte.toString(2).padStart(8, '0'); // index 0 = MSB
      for (let col = 0; col < 8; col++) {
        // CCW mapping: displayRow = 7 - col, displayCol = row
        grid[7 - col][row] = bits[col];
      }
    }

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
  };

  // Toggle a single pixel in working copy, mapping from displayed coords back to original instruction row/bit.
  // Display (rows x cols) = 8 x 15
  // Inverse of CCW mapping:
  //   originalRow = displayCol (0..14)
  //   originalCol = 7 - displayRow (0..7, where 0 index is MSB)
  // Bit mask uses MSB-first: mask = 1 << (7 - originalCol) = 1 << displayRow
  const togglePixel = (spriteIndex, displayRow, displayCol) => {
    setWorking(prev => {
      if (!prev) return prev;
      const copy = structuredClone(prev); // Node 18+/modern browser; fallback to JSON copy if needed
      const s = copy[spriteIndex];
      if (!s?.instructions) return prev;
      const rowIndex = displayCol; // original row
      if (rowIndex < 0 || rowIndex >= 15) return prev;

      const mask = 1 << displayRow; // derived as explained above
      const current = s.instructions[rowIndex] & 0xFF;
      const flipped = current ^ mask;

      // write back only the NN byte, preserving the 0x9NN form
      s.instructions[rowIndex] = (0x900 | (flipped & 0xFF));

      // preserve the 16th instruction (0x1NN terminator) untouched
      return copy;
    });
  };

  // Pane renderer; placeHeaderBelow toggles where the label/select appear
  const renderSpritePane = (label, index, setIndex, placeHeaderBelow = false) => {
    const sprite = viewSprites[index] || null;
    const name = sprite?.name ?? '(none)';
    const rows = sprite?.instructions?.slice(0, 15) ?? [];

    const onPixelClick = (r, c) => togglePixel(index, r, c);

    return (
      <>
        {!placeHeaderBelow && (
          <>
            <div className="pane-header">
              <label className="pane-title">{label}</label>
              <select
                className="sprite-select"
                value={index}
                onChange={(e) => setIndex(parseInt(e.target.value, 10))}
                disabled={isEditing} // lock selection during edit to avoid confusion
              >
                {viewSprites.map((s, i) => (
                  <option key={i} value={i}>
                    {`${i.toString().padStart(2, '0')} — ${s.name}`}
                  </option>
                ))}
              </select>
            </div>
            {/* <div className="pane-name">{name}</div> */}
          </>
        )}

        {rows.length === 15
          ? renderRotatedSprite(rows, onPixelClick)
          : <div className="placeholder">No sprite</div>}

        {placeHeaderBelow && (
          <>
             {/* <div className="pane-name">{name}</div> */}
            <div className="pane-header" style={{ marginTop: '8px' }}>
              <label className="pane-title">{label}</label>
              <select
                className="sprite-select"
                value={index}
                onChange={(e) => setIndex(parseInt(e.target.value, 10))}
                disabled={isEditing || isSaving}
              >
                {viewSprites.map((s, i) => (
                  <option key={i} value={i}>
                    {`${i.toString().padStart(2, '0')} — ${s.name}`}
                  </option>
                ))}
              </select>
            </div>
           
          </>
        )}
      </>
    );
  };

  // Edit controls
  const startEdit = () => {
    if (isEditing) return;
    // deep copy (preserve structure; ensure arrays are cloned)
    const cloned = structuredClone(sprites);
    setWorking(cloned);
    setIsEditing(true);
  };
  const cancelEdit = () => {
    setWorking(null);
    setIsEditing(false);
  };
  const saveEdit = async () => {
    if (!working) return;
    setIsSaving(true);
    setStatusMsg('');
  
    try {
      const res = await fetch('/api/sprites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sprites: working }),
      });
  
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        throw new Error(txt || `Save failed with status ${res.status}`);
      }
  
      // Option A: trust our local working copy
      setSprites(working);
  
      // Option B (safer): re-fetch the server copy
      // const refreshed = await fetch('/api/sprites').then(r => r.json());
      // setSprites(refreshed?.sprites ?? working);
  
      setWorking(null);
      setIsEditing(false);
      setStatusMsg('Saved.');
    } catch (err) {
      console.error(err);
      setStatusMsg('Save failed. Check server logs.');
    } finally {
      setIsSaving(false);
    }
  };
  
  return (
    <div className="viewer">
        <div className="toolbar">
        {!isEditing ? (
            <button className="btn" onClick={startEdit} disabled={viewSprites.length === 0 || isSaving}>
            Edit
            </button>
        ) : (
            <>
            <button className="btn btn-primary" onClick={saveEdit} disabled={isSaving}>
                {isSaving ? 'Saving…' : 'Save'}
            </button>
            <button className="btn" onClick={cancelEdit} disabled={isSaving}>Cancel</button>
            </>
        )}
        {statusMsg && <span className="status">{statusMsg}</span>}
        </div>

      {renderSpritePane('Top Sprite', topIndex, setTopIndex, false)}
      {renderSpritePane('Bottom Sprite', bottomIndex, setBottomIndex, true)}
    </div>
  );
};

export default SpriteViewer;
