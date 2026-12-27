# Siqi Liu · 刘思奇

[中文主页](https://jouskkk.github.io/) · [English](https://jouskkk.github.io/en.html) · [BibTeX](https://jouskkk.github.io/assets/Siqi-Liu.bib)

An academic profile covering enzyme engineering, computational structural biology and synthetic biology. The two editions list the same publications and Chinese patent applications.

## Explore MenD

Both views show protein chain A of [PDB 2X7J](https://www.rcsb.org/structure/2X7J), the crystal structure of *Bacillus subtilis* MenD from [Dawson et al., 2010](https://doi.org/10.1016/j.jmb.2010.06.025). For related work on feedback inhibition, see [Sun et al., 2025](https://doi.org/10.1021/acssynbio.5c00419).

The protein fills the first screen behind the name and introduction. Move the pointer across the page to turn it. Drag the background to rotate freely or click it to see the entire chain. Select **MenD** for the structural context and source. On a phone, swipe horizontally to turn the model and vertically to scroll the page. Pinch or use the scroll wheel in the expanded view to zoom.

Switch between **Ribbon** and **Atoms** to see the same orientation in both views. PyMOL provided the ribbon mesh. The atom view uses 4,507 protein atom positions from the same chain, retaining alternative A where present. The spheres distinguish carbon, nitrogen, oxygen and sulfur. Sphere sizes, lighting and colors are illustrative. The soft glow and points of light behind the model are decorative. Only the camera moves, and the structure stays fixed.

Scroll down to bring the publications into view. The camera follows your reading position, leaving room for the text. It draws back as the detailed model enters the research section and returns alongside the academic timeline. Drag the detailed model to take control of its orientation.

With the model focused, use the arrow keys to rotate, Space to pause or resume motion, Home to reset and Enter to expand. In the expanded view, use + and − to zoom and Escape to return. Pause in the opening scene to stop automatic rotation, pointer tracking and scroll-driven rotation. The site starts paused when your device requests reduced motion.

## Serving the site

GitHub Pages serves static files from the root of the main branch. No build is needed. The pages also work locally when the folder structure is preserved. Both WebGL 2 views share a single mesh download. A still from the same model appears during loading and on devices without WebGL 2. The background settles when scrolling stops below the opening scene. The detail view draws only while visible. When the browser falls back to software graphics, motion uses a smaller drawing buffer and vertex lighting, then resolves to a detailed still frame.

The site serves its own assets, including [Inter](assets/OFL-Inter.txt) and the display subset of [Noto Serif SC](assets/OFL-NotoSerifSC.txt) under the SIL Open Font License 1.1.
