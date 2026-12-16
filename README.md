# AARDesigns Tools

GitHub Pages publishes the root of `main` after each commit. Check the Pages workflow in Actions and open the published page after deployment.

## Updating the calculator

Replace `aov/index.html` and preserve the `aov4-register` storage key and record format. Test all five hinge types, the drawings, graph, local register, CSV and print preview with fictional data before release.

## Adding tools

Create `tool-name/index.html`, link back with `../`, and add a card linking to `tool-name/` in the root `index.html`. Use relative links and a separate storage key for each tool. Keep all code on this origin trusted because tools share browser storage.

