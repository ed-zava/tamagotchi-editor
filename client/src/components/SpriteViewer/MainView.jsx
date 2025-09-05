import React, { useEffect, useMemo, useState } from 'react';
import SpritePane from './SpritePane';
import Toolbar from './Toolbar';
import './SpriteViewer.css';

const MainView = () => {
  const [sprites, setSprites] = useState([]);
  const [topIndex, setTopIndex] = useState(0);
  const [bottomIndex, setBottomIndex] = useState(1);

  // Editing & status
  const [isEditing, setIsEditing] = useState(false);
  const [working, setWorking] = useState(null); // deep copy while editing
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    fetch('/api/sprites')
      .then((res) => res.json())
      .then((data) => {
        const list = data?.sprites ?? [];
        setSprites(list);
        if (list.length > 0) setTopIndex(0);
        if (list.length > 1) setBottomIndex(1);
      })
      .catch(() => setSprites([]));
  }, []);

  // Source of truth for rendering (original vs working copy)
  const viewSprites = useMemo(
    () => (isEditing && working ? working : sprites),
    [isEditing, working, sprites]
  );

  // Toggle a single pixel in working copy, mapping from display coords back to original instruction row/bit.
  // Display (rows x cols) = 8 x 15. Inverse of CCW:
  //   originalRow = displayCol (0..14)
  //   originalCol = 7 - displayRow (0..7, 0 is MSB)
  // Bit mask MSB-first => mask = 1 << (7 - originalCol) = 1 << displayRow
  const togglePixel = (spriteIndex, displayRow, displayCol) => {
    setWorking((prev) => {
      if (!prev) return prev;
      const copy = structuredClone(prev);
      const s = copy[spriteIndex];
      if (!s?.instructions) return prev;

      const rowIndex = displayCol;
      if (rowIndex < 0 || rowIndex >= 15) return prev;

      const mask = 1 << displayRow;
      const current = s.instructions[rowIndex] & 0xFF;
      const flipped = current ^ mask;

      // write back only the NN byte, preserving 0x9NN
      s.instructions[rowIndex] = (0x900 | (flipped & 0xFF));

      return copy;
    });
  };

  // Edit controls
  const startEdit = () => {
    if (isEditing) return;
    setWorking(structuredClone(sprites));
    setIsEditing(true);
    setStatusMsg('');
  };

  const cancelEdit = () => {
    setWorking(null);
    setIsEditing(false);
    setStatusMsg('');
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

      // Trust local working copy; alternatively re-fetch
      setSprites(working);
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
      <Toolbar
        isEditing={isEditing}
        isSaving={isSaving}
        statusMsg={statusMsg}
        onStartEdit={startEdit}
        onSave={saveEdit}
        onCancel={cancelEdit}
        canEdit={viewSprites.length > 0}
      />

      <SpritePane
        label="Top Sprite"
        index={topIndex}
        setIndex={setTopIndex}
        sprites={viewSprites}
        isEditing={isEditing}
        isSaving={isSaving}
        placeHeaderBelow={false}
        onPixelClick={togglePixel}
      />

      <SpritePane
        label="Bottom Sprite"
        index={bottomIndex}
        setIndex={setBottomIndex}
        sprites={viewSprites}
        isEditing={isEditing}
        isSaving={isSaving}
        placeHeaderBelow={true}
        onPixelClick={togglePixel}
      />
    </div>
  );
};

export default MainView;
