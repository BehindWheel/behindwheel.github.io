"use client";

import { DRIVE_START_LABEL, DRIVE_STOP_LABEL } from "@/lib/alerts/messages";

type DriveButtonProps = {
  active: boolean;
  onToggle: () => void;
};

// The drive mode's start/stop toggle: the app's Arrow glyph starts the drive,
// its undo glyph ends it. Both stay mounted so CSS can crossfade/rotate them.
export default function DriveButton({ active, onToggle }: DriveButtonProps) {
  const label = active ? DRIVE_STOP_LABEL : DRIVE_START_LABEL;
  return (
    <button
      type="button"
      className={`filter-button drive-button${active ? " drive-button-active" : ""}`}
      aria-label={label}
      title={label}
      onClick={onToggle}
    >
      <span className="drive-button-icons" aria-hidden="true">
        <span className="svg-icon icon-drive-start drive-icon-start" />
        <span className="svg-icon icon-undo drive-icon-stop" />
      </span>
    </button>
  );
}
