
import React from "react";
import "../styles/poem.css";

export default function RosePoem({ visible = true }) {
  return (
    <div className={`rose-poem ${visible ? "poem-visible" : ""}`}>

      <div className="poem-side poem-left">
        <div className="poem-stanza">
          In scattered sparks, beneath the night,<br />
          I built for you a rose of light.<br />
          Each little star, each glowing hue,<br />
          Was born from thoughts of only you.
        </div>

        <div className="poem-stanza">
          Your smile, Annu, my sweetest song,<br />
          Has made my lonely nights less long.<br />
          And in your eyes, so warm and true,<br />
          I found a world I never knew.
        </div>
      </div>

      <div className="poem-side poem-right">
        <div className="poem-stanza">
          I do not ask for skies so blue,<br />
          Just quiet moments spent with you.<br />
          To hold your hand, to share my days,<br />
          To love you in a thousand ways.
        </div>

        <div className="poem-stanza">
          So here I stand, my heart in view,<br />
          With all my love, I ask of you.<br />
          Will you be mine, my one, my muse,<br />
          The special soul I'd always choose?
        </div>

        <div className="poem-signature">
          Forever yours, Adu ♡
        </div>
      </div>

    </div>
  );
}
