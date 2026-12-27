# Siqi Liu · 刘思奇

[中文主页](https://jouskkk.github.io/) · [English](https://jouskkk.github.io/en.html) · [BibTeX](https://jouskkk.github.io/assets/Siqi-Liu.bib)

An academic profile covering enzyme engineering, computational structural biology and synthetic biology. The two editions list the same publications and Chinese patent applications.

## Explore MenD

Both views show protein chain A of [PDB 2X7J](https://www.rcsb.org/structure/2X7J), the crystal structure of *Bacillus subtilis* MenD from [Dawson et al., 2010](https://doi.org/10.1016/j.jmb.2010.06.025). For related work on feedback inhibition, see [Sun et al., 2025](https://doi.org/10.1021/acssynbio.5c00419).

The protein fills the first screen behind the name and introduction. Move the pointer across the page to turn it. Drag the background to rotate freely or click it to see the entire chain. Select **MenD** for the structural context and source. On a phone, swipe horizontally to turn the model and vertically to scroll the page. Pinch or use the scroll wheel in the expanded view to zoom.

Scroll from the opening scene to **Publications** to see individual atoms emerge from the ribbon. At **Research** a molecular surface encloses the atoms. As you reach **Experience**, patches of red and blue reveal the electrostatic potential on that same surface. Continue to **Contact** to watch 53,904 points peel away from the surface and spiral outwards. In [Contact](https://jouskkk.github.io/#contact), the two arms turn slowly. Sweep the pointer or a fingertip through them to part the particles. Click or tap the nebula to send a luminous wave out from that point. The wave pushes stars outward as it passes, then they settle back into the rotating arms. Several waves can travel at once. The hint fades after your first wave. With a keyboard, focus **Click the nebula** and press Enter or Space to send a wave from the highlighted star. The small pause button freezes the orbit, particles and waves. Scrolling back still draws the particles together into the protein.

Use **Ribbon**, **Atoms**, **Surface** or **ESP** to compare representations from one angle. You can drag the model under **Research** and open the color scale under **Experience** for a larger view and a note on the calculation. Choose **Tide**, **Dusk** or **Amber** from the sphere in the header. The electrostatic scale stays the same across palettes. Your browser saves the theme locally if storage is available.

PyMOL generated the ribbon. The atom view uses the 4,507 protein atom positions of chain A, choosing alternate location A where present. Colors distinguish carbon, nitrogen, oxygen and sulfur. UCSF ChimeraX generated the outer solvent-excluded surface of this isolated chain with a 1.4 Å probe and a 0.75 Å grid. Its 107,820 triangles share the coordinate frame of the ribbon and atoms.

The **ESP** view uses the [ChimeraX Coulombic approximation](https://www.cgl.ucsf.edu/chimerax/docs/user/commands/coulombic.html) for protein residues 2–580 of chain A alone. ChimeraX assigned standard charges, including automatically placed hydrogens, with free termini. Hydrogen charges were combined with those of their heavy atoms. The field was sampled 1.4 Å along the outward normals with a distance-dependent dielectric of 4d. The scale runs from red at −10 through white at zero to blue at +10 kcal/(mol·e). Values beyond these limits use the endpoint colors. Cofactors, ions and other chains are excluded. This simplified view cannot predict the potential of the full complex. The particle paths are a visual effect and carry no information about molecular dynamics.

With the model focused, use the arrow keys to rotate, Space to pause or resume motion, Home to reset and Enter to expand. In the expanded view, use + and − to zoom and Escape to return. Pause in the opening scene to stop automatic rotation, pointer tracking and all scroll-driven changes to the model. The site starts paused when your device requests reduced motion.

## Serving the site

GitHub Pages serves static files from the root of the main branch. No build is needed. The pages also work locally when the folder structure is preserved. Both WebGL 2 views share each mesh download. The ribbon loads first. If the surface fails to load, the atom view remains available. If only the potential file is missing, the surface retains its original colors and still disperses into particles. A still from the same model appears during loading and on devices without WebGL 2. The opening scene and the nebula have their own motion. Other sections settle when scrolling and pointer input stop. When the page is hidden, the animation pauses. The detail view draws only while visible. With software graphics, the browser uses a smaller drawing buffer during motion.

The site serves its own assets, including [Inter](assets/OFL-Inter.txt) and the display subset of [Noto Serif SC](assets/OFL-NotoSerifSC.txt) under the SIL Open Font License 1.1.
