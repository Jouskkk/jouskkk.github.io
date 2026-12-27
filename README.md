# Siqi Liu · 刘思奇

[中文主页](https://jouskkk.github.io/) · [English](https://jouskkk.github.io/en.html) · [BibTeX](https://jouskkk.github.io/assets/Siqi-Liu.bib)

An academic profile covering enzyme engineering, computational structural biology and synthetic biology. The two editions list the same publications and Chinese patent applications.

## Explore MenD

Both views show protein chain A of [PDB 2X7J](https://www.rcsb.org/structure/2X7J), the crystal structure of *Bacillus subtilis* MenD from [Dawson et al., 2010](https://doi.org/10.1016/j.jmb.2010.06.025). For related work on feedback inhibition, see [Sun et al., 2025](https://doi.org/10.1021/acssynbio.5c00419).

The protein fills the first screen behind the name and introduction. Move the pointer across the page to turn it. Drag the background to rotate freely or click it to see the entire chain. Select **MenD** for the structural context and source. On a phone, swipe horizontally to turn the model and vertically to scroll the page. Pinch or use the scroll wheel in the expanded view to zoom.

Scroll from the opening scene to **Publications** to see the ribbon give way to atoms. Continue to **Research** to watch a molecular surface spread over the atoms. Both transitions follow the scroll position. Stop anywhere to see how the views line up, or scroll back to retrace the change.

Use **Ribbon**, **Atoms** and **Surface** to explore the same structure from a fixed angle. Drag the model under **Research** for a closer look. The sphere in the header offers three color palettes, **Tide**, **Dusk** and **Amber**. An explicit selection is stored in your browser when local storage is available.

PyMOL generated the ribbon. The atom view shows 4,507 protein atom positions from chain A, using alternate location A where present. The sphere colors distinguish carbon, nitrogen, oxygen and sulfur. UCSF ChimeraX generated the outer solvent-excluded surface of that same isolated chain with a 1.4 Å probe and a 0.75 Å grid. The web mesh contains 107,820 triangles. All three views share the same coordinate frame. The atom sizes, surface colors and lighting are illustrative. They carry no information about electrostatic potential, catalytic activity or dynamics.

With the model focused, use the arrow keys to rotate, Space to pause or resume motion, Home to reset and Enter to expand. In the expanded view, use + and − to zoom and Escape to return. Pause in the opening scene to stop automatic rotation, pointer tracking and all scroll-driven changes to the model. The site starts paused when your device requests reduced motion.

## Serving the site

GitHub Pages serves static files from the root of the main branch. No build is needed. The pages also work locally when the folder structure is preserved. Both WebGL 2 views share each mesh download. The ribbon loads first. If the surface fails to load, the atom view remains available. A still from the same model appears during loading and on devices without WebGL 2. The background settles when scrolling stops below the opening scene. The detail view draws only while visible. When the browser falls back to software graphics, motion uses a smaller drawing buffer and vertex lighting, then resolves to a detailed still frame.

The site serves its own assets, including [Inter](assets/OFL-Inter.txt) and the display subset of [Noto Serif SC](assets/OFL-NotoSerifSC.txt) under the SIL Open Font License 1.1.
