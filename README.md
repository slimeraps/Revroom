# REVROOM

An offline engine simulator for exploring how engine choice, boost, cams and exhaust geometry change sound and power.

## Start

Open [outputs/Revroom.html](outputs/Revroom.html) in Chrome or Edge and click Start. The app runs from one file with no build or external audio assets. Start at low volume. The open wastegate gets louder near full boost.

- Hold Space to rev. Hold W to launch, E to upshift, Q to downshift, S to brake and N for neutral.
- For the cammed V8 idle, select LS3, naturally aspirated, Big cam, Unmuffled and Dual. Switch to Mild to compare.
- For turbo flutter, select SR20DET or 2JZ, Turbo and Flutter. Accelerate under load and lift off. Try different turbo sizes at the same boost.
- Use the dyno to compare builds. Power and torque are estimates.

## Development

Edit outputs/Revroom.html directly. Its physics script models cylinder charge, heat release, exhaust flow and pressure waves. The audio worklet renders those signals and synthesizes induction sounds. A worker runs the dyno preview. The page includes calibration references. Recordings informed the numerical settings and are never mixed into playback.

After editing, reload the file and test idle, free revs, throttle release, shifts and a full dyno pull.
