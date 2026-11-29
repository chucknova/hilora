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

import { initHeader } from "./header.js";
import { initSoundToggle } from "./sound.js";
import { initAnimations } from "./animations/index.js";

initHeader();
initSoundToggle(document.querySelector(".sound-toggle"));

// Wait for web fonts so SplitText measures the real glyphs (prevents line jumps)
document.fonts.ready.then(initAnimations);
