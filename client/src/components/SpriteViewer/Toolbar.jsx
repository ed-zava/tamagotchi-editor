import React from 'react';
import './SpriteViewer.css';

function Toolbar({ isEditing, isSaving, statusMsg, onStartEdit, onSave, onCancel, canEdit }) {
  return (
    <div className="toolbar">
      {!isEditing ? (
        <button className="btn" onClick={onStartEdit} disabled={!canEdit || isSaving}>
          Edit
        </button>
      ) : (
        <>
          <button className="btn btn-primary" onClick={onSave} disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save'}
          </button>
          <button className="btn" onClick={onCancel} disabled={isSaving}>
            Cancel
          </button>
        </>
      )}
      {statusMsg && <span className="status">{statusMsg}</span>}
    </div>
  );
}

export default Toolbar;
