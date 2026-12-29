import { useCallback, useEffect, useState } from "react";

export function useCallSimulation() {
  const [active, setActive] = useState(false);
  const [recordingPaused, setRecordingPaused] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [active]);

  const startCall = useCallback((initialSeconds = 14) => {
    setRecordingPaused(false);
    setCallSeconds(initialSeconds);
    setActive(true);
  }, []);

  const endCall = useCallback(() => {
    setActive(false);
    setRecordingPaused(false);
  }, []);

  const togglePause = useCallback(() => {
    setRecordingPaused((prev) => !prev);
  }, []);

  return {
    active,
    recordingPaused,
    callSeconds,
    startCall,
    endCall,
    togglePause,
  };
}
