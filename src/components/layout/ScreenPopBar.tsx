import { PauseCircle, PhoneOff, PlayCircle, ShieldCheck } from "lucide-react";
import { formatCompactSec } from "../../utils/format";
import { Badge } from "../ui/Badge";

interface ScreenPopBarProps {
  callerName: string;
  crmId: string;
  topic: string;
  callSeconds: number;
  recordingPaused: boolean;
  onTogglePause: () => void;
  onEndCall: () => void;
}

export function ScreenPopBar({
  callerName,
  crmId,
  topic,
  callSeconds,
  recordingPaused,
  onTogglePause,
  onEndCall,
}: ScreenPopBarProps) {
  return (
    <div className={`screenpop-bar${recordingPaused ? " paused" : ""}`} role="status">
      <div className="screenpop-meta">
        <span className="pulse-dot" aria-hidden="true" />
        <strong>Inbound Call · {callerName}</strong>
        <Badge tone="slate" className="mono">
          {crmId}
        </Badge>
        <Badge tone="teal">Topic: {topic}</Badge>
        <Badge tone="emerald">
          <ShieldCheck size={11} /> Verified (MFA)
        </Badge>
        <span className="mono tabular screenpop-timer">{formatCompactSec(callSeconds * 1000)}</span>
        {recordingPaused && <Badge tone="amber">Recording Paused · PCI Mode</Badge>}
      </div>
      <div className="screenpop-actions">
        <button
          type="button"
          className={`btn btn-sm${recordingPaused ? " btn-amber" : ""}`}
          onClick={onTogglePause}
        >
          {recordingPaused ? <PlayCircle size={13} /> : <PauseCircle size={13} />}
          {recordingPaused ? "Resume Recording" : "Pause Recording (PCI)"}
        </button>
        <button type="button" className="btn btn-sm btn-danger" onClick={onEndCall}>
          <PhoneOff size={13} /> End Call
        </button>
      </div>
    </div>
  );
}
