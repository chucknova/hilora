import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/header.css";
import "./styles/hero.css";
import "./styles/creds.css";
import "./styles/verify.css";
import "./styles/featured.css";
import "./styles/different.css";
import "./styles/fields.css";
import "./styles/cta.css";
import "./styles/footer.css";

import { initHeader } from "./header.js";
import { initSoundToggle } from "./sound.js";
import { createLoader } from "./loader.js";
import { initAnimations } from "./animations/index.js";

const loader = createLoader();
initHeader();
initSoundToggle(document.querySelector(".sound-toggle"));

// The loader waits for the hero's fonts and images (so SplitText measures the
// real glyphs), then the animations are set up and the loader lifts as the
// intro starts underneath it.
loader.ready.then(() => {
  performance.mark("hilora:init-start");
  initAnimations();
  performance.mark("hilora:init-end");
  loader.hide();
});
