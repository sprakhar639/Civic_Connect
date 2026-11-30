import { ImageOff } from "lucide-react";
import { useState } from "react";

import { ISSUE_TYPES } from "../../config/domain";
import IssueTypeIcon from "./IssueTypeIcon";

// Shows the evidence frame from the AI service. Sample incidents have no real
// frame, so they get a clearly labelled placeholder instead of a stock photo.
export default function EvidenceImage({
  incident,
  className = "",
  showLabel = true,
}) {
  const [failed, setFailed] = useState(false);
  const meta = ISSUE_TYPES[incident.type];

  if (incident.imageUrl && !failed) {
    return (
      <img
        src={incident.imageUrl}
        alt={`${meta?.label} evidence for ${incident.id}`}
        onError={() => setFailed(true)}
        className={`object-cover ${className}`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={
        incident.imageUrl
          ? "Evidence image failed to load"
          : "No evidence image available"
      }
      className={`relative flex flex-col items-center justify-center gap-2 overflow-hidden border-b border-line bg-slate-100 text-slate-600 ${className}`}
    >
      <div
        className={`relative grid place-items-center rounded-lg border ${showLabel ? "size-12" : "size-8"}`}
        style={{
          borderColor: meta?.color,
          color: meta?.color,
          backgroundColor: "#FFFFFF",
        }}
      >
        {incident.imageUrl ? (
          <ImageOff className="size-5" />
        ) : (
          <IssueTypeIcon type={incident.type} className="size-5" />
        )}
      </div>
      {showLabel && (
        <>
          <span className="relative text-[11px] font-medium tracking-wide uppercase">
            {incident.imageUrl
              ? "Image unavailable"
              : incident.isSample
                ? "Demo record · evidence unavailable"
                : "Evidence not available"}
          </span>
          <span className="absolute top-2 left-2 rounded border border-slate-200 bg-white/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
            {incident.camera.id}
          </span>
        </>
      )}
    </div>
  );
}
