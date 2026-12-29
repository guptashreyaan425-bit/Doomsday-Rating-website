import { useEffect, useState } from "react";
import "./Doomintro.css";

export default function DoomIntro() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem("doomIntroSeen")) return;

    setVisible(true);

    const timer = setTimeout(() => {
      closeIntro();
    }, 4500);

    return () => clearTimeout(timer);
  }, []);

  function closeIntro() {
    sessionStorage.setItem("doomIntroSeen", "true");
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="doom-intro">
      <div className="doom-background" />

      <button className="skip-button" onClick={closeIntro}>
        SKIP INTRO →
      </button>

      <div className="doom-content">
        <video
          className="doom-character"
          src="/doctor-doom-walk.webm"
          autoPlay
          muted
          playsInline
          onEnded={closeIntro}
        />

        <h1>DOOMSDAY</h1>
        <p>THE WORLD IS WATCHING.</p>
      </div>

      <div className="doom-flash" />
    </div>
  );
}