# REVROOM 1.3

An offline engine simulator for exploring how engine choice, boost, cams and exhaust geometry change sound and power.

## Start

Download the [Windows installer](https://github.com/slimeraps/Revroom/releases/latest/download/Revroom-Setup.exe) or [portable HTML app](https://github.com/slimeraps/Revroom/releases/latest/download/Revroom.html) from the [latest release](https://github.com/slimeraps/Revroom/releases/latest). The installer is unsigned and uses Microsoft Edge.

For portable use, open the downloaded file or [outputs/Revroom.html](outputs/Revroom.html) in Chrome or Edge and click Start. The app runs from one file with no build or external audio assets. Start at low volume. The open wastegate gets louder near full boost.

- Hold Space to rev. Hold W to launch, E to upshift, Q to downshift, S to brake and N for neutral.
- For the cammed V8 idle, select LS3, naturally aspirated, Big cam, Unmuffled and Dual. Switch to Mild to compare.
- For turbo flutter, select SR20DET or 2JZ, Turbo and Flutter. Accelerate under load and lift off. Try different turbo sizes at the same boost.
- Use the dyno to compare builds. Power and torque are estimates.

## Listen to each engine

**Match induction to engine** starts enabled. It selects a single turbo for the EJ25 and SR20DET, parallel twins for the 2JZ, and natural aspiration for the LS3, 1LR and F140. The 1LR also gets individual throttle bodies. These are representative builds. Changing induction type or hardware, resetting the simulator or loading a build switches matching off. Check the box again to restore it.

Compare a free rev with a pull in Drive at the same RPM. Under load the exhaust pulses get stronger, intake flow increases and a turbo has more energy to spool. The sound follows the firing pulses, header lengths and cylinder banks. Listen for the EJ25's uneven pulse arrivals, the LS3's uneven big-cam idle and the higher firing frequencies of the V10 and V12 as they approach redline.

### Sound check

Open **Sound** and start at low volume. A button in Sound check selects the sound for the current build and plays it through the current listening position. If the engine is off, the button starts it at idle. Previews leave boost, fuel and combustion counts alone.

- **SR20DET** — Compare Flutter, Blow-off and Recirc. The preview uses a reference release at 14 psi. Try Small and Big in Induction. In Drive, hold **W** to build boost, tap **E** to shift, then release **W**. The wheel keeps whistling as the air pulses through the intake. The pulses fade and spread out as pressure falls. Opening the throttle again cuts the release short.
- **LS3** — Choose Unmuffled and compare Natural, Crackle and Gunshot. Crackle previews a string of smaller hits. Gunshot has a heavier pressure front and a longer tail. Use **Ignition → Intake bang** for a shorter sound at the inlet. With the engine running, the solver controls the number, timing and energy of actual pops.
- **2JZ** — Try a dyno pull with parallel twins. Engine bay brings the two shafts forward. Exterior balances the rising whistle against the exhaust. Each wheel responds to its own bank, with brighter harmonics as it accelerates. For the exhaust alone, choose Unmuffled, Exhaust only and Fixed gain, then free rev. The 2JZ has its own outlet calibration so the open wastegate retains its level.

**Turbo spool** and **Lift-off** adjust the two layers independently, relative to Intake sound. Both are muted by Exhaust only. The Backfire volume link goes to its slider in Ignition. Named builds and exports remember both new levels. Earlier builds load with both at 100%.

### Sound controls

- Click **Start engine** to hear the starter, ignition and RPM flare. Click **Stop engine** for shutdown. Drive, rev, sound tests and dyno shortcuts can start immediately. Turn up **Cam lope** for a rougher idle on any engine.
- Open **Sound** to switch between Exterior, Interior, Engine bay and Tailpipe. Interior softens high frequencies and brings out gear whine. Transmission adjusts both whine and the clicks of a gear change. Exhaust only mutes the transmission.
- **Silencer packing** softens the high end. Raise **Resonator depth** to enable the **Drone frequency** control. Start at the firing frequency shown in Builder at the RPM where the exhaust drones. These controls change the sound, while the existing pipe diameter, length, collector routing and muffler also affect gas flow.
- **Fixed gain** is next to **Exhaust only** on the dashboard. It starts on. Revroom remembers both on and off in local browser storage, separately from engine builds. Reset leaves it alone. Fixed gain preserves the difference between idle and load, bypasses exhaust body and bite and mutes the engine recording. The turbo blend stays active.
- Set **Turbo pitch** below **Turbo size**. The range is 0 to +18 semitones. The default of +12 raises the whistle one octave without changing the RPM gauge, boost or spool time. The pitch is saved with each build. Older saves start at +12.
- Press **Hear recordings** for three seconds of the selected spool and flutter alone, with a 14 psi target. The button starts the engine if needed. Press it again to stop or use the throttle to return to driving.
- Under **Recordings**, choose **Blend recordings** and set **Turbo blend** (default 75%). At 0% the spool and flutter are synthesized. At 100% both use just the recordings. Each size uses a different recorded spool layer. Flutter uses seven recorded air pulses. **Simulation only** mutes both engine and turbo samples. **Exhaust only** also silences the simulated intake and turbo. Turn off Fixed gain to blend a related engine recording on the five engines that have one.
- For a long, sharp release select **SR20DET → Turbo → Big → Flutter**. Choose Engine bay, build boost in Drive and release W quickly. Try 14 psi first. Raise **Lift-off** for more volume or **Turbo blend** for more recorded sound. The open wastegate gets a short accent on opening, settling to about 1 dB above the previous mix.

### Launch and overrun

In **Ignition**, arm **Two-step** and choose a launch RPM. At rest, hold S and then W to build revs in first gear. Release S to launch. Turbo builds can use **Street** or **Rally** anti-lag to retain shaft speed briefly after a lift. The bypass airflow, late ignition and exhaust heat are approximations.

Choose **Natural**, **Crackle** or **Gunshot** for the afterfire character. Start at low volume. Tailpipe flames follow exhaust ignition events, with intensity scaled by event strength and muffling.

### Backfires and lift-off

Open **Ignition** and try **Exhaust pop** and **Intake bang** at low volume. Both start the engine if needed. These sound tests use the current mix and leave the simulated event counters alone.

- Hold the throttle above 3,500 RPM for a moment and release it. Hot exhaust and unburned fuel can produce a short, irregular run of pops. Try lifting under load or shifting at high RPM.
- **Lift-off fuel** controls how much fuel remains for those pops. Set it to zero to disable them. A hard spark cut can still leave unburned fuel in the exhaust. A hard fuel cut stops injection.
- To hear an intake backfire during a misfire, choose a failed cylinder and raise the air/fuel ratio above 14.7. Turn off **Exhaust only** to hear the intake.
- **Backfire volume** changes the sound of both events without changing their frequency. Zero mutes them. A muffled exhaust also softens the exhaust pop.

## Ignition and engine health

Use the workshop links at the top to jump between panels. The engine controls stay in reach as you scroll.

1. **Ignition** — Adjust base spark in Builder, then set timing trims at 1,000, 3,500 and 6,500 RPM. Revroom interpolates between them and applies light-load advance, boost retard and knock protection. The chart compares steady full-throttle timing with the live spark command. Progressive limiting pulls timing and skips charges over the last 4% of the rev range. Hard spark cut leaves fuel in the exhaust. Hard fuel cut stops injection.
2. **Faults** — Choose a failed cylinder or raise the random misfire percentage. Numbers identify physical cylinders, displayed in firing order. The counters show intake backfires and exhaust afterfires separately.
3. **Health** — Adjust fuel grade, cooling and oil level. Hot oil reduces pressure. Knock protection removes up to 10° of advance. Persistent knock beyond that range, oil starvation, heat or excessive piston speed cause wear. Damage increases drag and misses, reduces torque and stops the engine at 100%. Correct the cause and choose Repair engine to start again. Heat and wear remain with each engine during this session. Reloading clears them. Timescales are accelerated.
4. **Induction** — Select Individual to use one throttle per cylinder. Turbo offers a single shaft or parallel twins driven by separate groups of exhaust pulses. Blower offers Roots, twin screw and centrifugal superchargers. Each has a distinct boost curve, drive loss, intake heating and whine.

## Cutaway

Start the engine and select Cutaway. Choose a cylinder to track its piston travel, valve opening and latest combustion state. Slow motion runs at 1/60 speed with the latest firing flags. Live follows worklet crank phase and may skip cycles at high speed. Inspect holds the view while the simulator continues running. Drag the crank through 720° to inspect valve overlap even with the engine stopped.

The drawing unfolds every engine into firing order, including boxer and V engines. This is a schematic of the slider-crank geometry and effective port timing. Each valve represents the total flow area on that side. Each cylinder keeps its number when you change the firing order. The labels identify cylinders in the simulation and may differ from manufacturer numbering.

## Development

Edit outputs/Revroom.html directly. Its physics script models cylinder charge, heat release, exhaust flow and pressure waves. The audio worklet renders those signals and synthesizes induction sounds. A worker runs the dyno preview. The page lists acoustic references separately from the five embedded engine clips.

After editing, reload the file and test idle, free revs, throttle release, shifts and a full dyno pull.

Run `node tools/render-audio.cjs` for eight stereo WAV files in `outputs/sounds`. The first six use a controlled 12-second sweep with idle, a loaded pull to redline and throttle release at 8.2 seconds. The seventh demonstrates the LS3 intake bang at 1 second, exhaust pop at 2 seconds, spark cut at 4,500 RPM and lift at 5.5 seconds. The eighth demonstrates the simulated SR20DET starting, building boost on two-step, launching, shifting, lifting with anti-lag and shutting down. The renderer runs the app's audio worklet at 48 kHz with the same gain for every track. The sweep timings are for comparison and do not measure vehicle acceleration.

Run `node tools/render-audio.cjs --turbos` for matching Small, Street and Big pulls in `outputs/turbos`. The SR20DET runs to 5,900 rpm with a 14 psi target. All three lift at 4 seconds with Fixed gain on and Turbo blend at 75%. Run `node tools/render-audio.cjs --turbos --dry` for comparison tracks in `outputs/turbos-dry` with Turbo blend at 0%. See [turbo recordings, compressor maps and measurements](docs/turbo-sound.md) for the tuning notes.

Run `node tools/render-audio.cjs --recordings` for the three isolated dashboard previews in `outputs/recordings`. Run `node tools/render-audio.cjs --six` for the 2JZ exhaust alone at idle, on a free rev to 6,600 rpm and on overrun in `outputs/six`. The boost target is zero to keep the wastegate closed.

Run `node tools/render-audio.cjs --effects` to create three 48 kHz stereo comparisons in `outputs/effects`. They use the same playback gain and default turbo samples with engine recording loops disabled. The LS3 lifts at 1.38 and 3.63 seconds. The SR20DET lifts at 3.2 seconds with overrun fuel off. The 2JZ shifts at 2.7 seconds and lifts at 5.7 seconds. To compare another simulator build, set `REVROOM_HTML` to its HTML file and pass a separate output directory after `--effects`.

## Audio credits

Short mono excerpts were trimmed and filtered. Continuous loops are crossfaded. The recordings represent related vehicles. They do not cover every engine speed and load.

- Small spool uses [Opel Astra Diesel 19CDTi Start Idle Rev Off.wav](https://freesound.org/people/digifishmusic/sounds/28641/) by digifishmusic under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The excerpt was isolated, pitch-stabilized, looped and dynamically resampled. Include this credit with redistributions of the Small sample or rendered mixes using it.
- Street spool uses [audiwhistle.mp3](https://freesound.org/people/fredless/sounds/181165/) by fredless. Big uses two bands of editboy23’s Supra recording. Flutter uses seven bursts from [Turbo Spooling and Blow Off.WAV](https://freesound.org/people/EwanPenman11/sounds/659544/) by EwanPenman11. These three sources are CC0.
- The WRX, Supra and Corvette clips are [CC0](https://creativecommons.org/publicdomain/zero/1.0/) effects from Freesound by [ulose2piranha](https://freesound.org/people/ulose2piranha/sounds/273334/), [editboy23](https://freesound.org/people/editboy23/sounds/496171/) and [Angel_soto](https://freesound.org/people/Angel_soto/sounds/712593/).
- Edvvc’s [Lexus LF-A](https://commons.wikimedia.org/wiki/File:Lexus_LF-A.ogg) and [Ferrari 599 HGTE](https://commons.wikimedia.org/wiki/File:Ferrari_599_HGTE.ogg) recordings and their pitch-stabilized adaptations are licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Keep attribution and share-alike terms with adaptations, including mixed demos featuring these clips.

## Windows 10 and 11

Run `Revroom-Setup.exe` with Microsoft Edge installed. Setup puts the offline HTML app in `%LOCALAPPDATA%\Programs\Revroom` and creates desktop and Start menu shortcuts. It uses Edge app mode. Windows Settings → Apps can uninstall it. This build is unsigned. Managed PCs that block local file URLs may also block the app.

To compile from source, install NSIS 3 and run `makensis windows/Revroom.nsi` from the repository root. The output is `outputs/Revroom-Setup.exe`. The Windows workflow builds the installer, checks installed files and shortcuts, loads the installed page in headless Edge, checks removal and uploads the installer.

## Engine builder

Adjust bore, stroke and rod ratio to change swept volume and piston motion. Compare estimated power curves with Pin build. Try a lighter rotating assembly in Drive for faster revs. The simplified gasoline heat model assumes peak heat release at 13:1 AFR. Intake temperature is specified before boost heating. Knock and wear are illustrative estimates. Do not use them to determine safe tuning limits or durability.

Exhaust body adds low frequency pulse energy and bite brings out sharper transients. Both controls are per engine. Set both to zero to hear the unenhanced signal. Fixed gain bypasses both controls.

### Crank and cylinders

Open **Builder → Crank & cylinders**. Each row represents a firing slot. Choose another cylinder to swap the pair. Fuel, spark, loss and exhaust runner assignments follow the physical cylinder. Each TDC entry is the crank angle at compression top dead center within a 720° four-stroke cycle. The first is fixed at zero and adjacent events must be at least 15° apart, including the gap back to zero.

Use **Crossplane four** on the SR20DET or **Flat-plane V8** on the LS3 to hear different pulse spacing or bank patterns. Even spacing restores uniform intervals and keeps the order. Reset crank & trims restores both. Arbitrary schedules are experimental and may require different hardware or be mechanically infeasible.

Set cylinder trims after the ECU corrections. Positive fuel lowers the commanded air/fuel ratio. Positive spark adds advance. Loss models trapped charge escaping under compression. Run the engine to compare each cylinder’s commanded mixture, timing, peak absolute pressure and indicated work per cycle. Press Enter to apply an edit or Escape to cancel.

### Valvetrain and ECU

Factory, Street and Race adjust opening, duration, intake and exhaust lift, and lobe fullness. A higher spring rate delays valve float and increases friction. The float estimate uses relative spring stiffness, lift, duration and lobe shape.

Fuel and spark tables have four throttle rows and five RPM columns. The solver interpolates between cells and holds the edge values beyond the grid. The highlighted cell is the nearest one. Fuel changes are percentages relative to the base mixture. Ignition changes are degrees added to base spark and the Ignition panel corrections. Zero both maps removes only these table corrections.

### Turbo and boost

Choose **Fit turbo** if needed. The compressor chart shows corrected mass flow per wheel against absolute pressure ratio. It overlays efficiency contours, surge and choke limits, a full-throttle sweep and the current operating point. These are synthetic estimates for three compressor sizes. Efficiency and intercooler effectiveness change charge temperature.

The main boost slider sets the overall target. Each of the six gear sliders sets a maximum in Drive. A setting of 32 psi removes the extra limit. Neutral and dyno pulls use the overall target. Flow limits and spool time can keep actual boost lower.

### Named builds and JSON files

Choose a build name and click **Save build**. Changing the name creates a separate entry. Select any saved engine and click **Load** to switch to it in neutral. Revroom can still load v1.1 saves from the same browser storage. Save under a new name to keep a converted copy. Use **Export JSON** before moving the app, changing browser profiles or clearing browser data.

**Import JSON** opens a validated Revroom engine file up to 128 KB and applies its settings. Saving it locally is a separate action. Files contain design inputs and control settings. They omit audio data, current damage, temperatures, speed and driving inputs. **Factory tune** resets the active engine’s geometry, crank, trims, valvetrain, ECU and compressor settings. Saved engines stay intact.

Try [SR20DET Crossplane street](examples/SR20DET-Crossplane-street.revroom.json) for a 5 psi first-gear cap and uneven firing intervals, or [LS3 Flat-plane race](examples/LS3-Flat-plane-race.revroom.json) for alternating banks and a race cam profile. These are examples for the simulator.

## Regression checks

Run these from the repository root with a current Node.js installation. No packages are needed.

```sh
node tests/ignition.cjs
node tests/health.cjs
node tests/induction.cjs
node tests/cutaway.cjs
node tests/audio.cjs
node tests/afterfire.cjs
node tests/sound.cjs
node tests/turbo.cjs
node tests/bursts.cjs
node tests/flutter.cjs
node tests/spool.cjs
node tests/effects.cjs
node tests/launch.cjs
node tests/startup.cjs
node tests/recordings.cjs
node tests/turbo-samples.cjs
node tests/six-level.cjs
node tests/listening.cjs
node tests/crank.cjs
node tests/ecu.cjs
node tests/compressor.cjs
```

The audio tests check stereo levels, solver output, differences between free revs, load and overrun, and backfire audibility at 44.1 and 48 kHz. They also check ignition events and turbo response. The effects checks cover pulse timing, flutter frequency bands, rotor harmonics and blade pass, stereo headroom, overlapping afterfires and high-rate playback up to 96 kHz. Use headphones at low volume for a separate listening check.

With Python Playwright and Chromium installed, run `python tests/builder.py` to exercise the builder in an isolated browser profile, including downloads, legacy saves and invalid imports.
