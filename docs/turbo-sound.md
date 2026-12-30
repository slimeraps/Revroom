# Revroom turbo sound

## Listening test

Choose the SR20DET, a single turbo, 14 psi, Flutter, and the Engine bay listener. Switch overrun fuel off to isolate the release. Use a dyno pull or drive under load. With the same throttle input, Small should whistle early, Street should build through the middle of the pull, and Big should come in late and carry its whistle longer after lift. Try opening the throttle again a fraction of a second after lifting.

For a repeatable comparison, run `node tools/render-audio.cjs --turbos`. Each WAV contains 5.5 seconds of the same simulated SR20DET pull to 5,900 rpm. Listen at 4 seconds for lift. The boost target, listening position, and gain are identical. Each compressor has its own pressure limit, acceleration, and coast time. The controlled ramp makes comparisons easier but does not predict acceleration times.

## Recorded layers

In the turbo setup, press **Hear recordings** to audition the selected recorded spool and flutter alone for three seconds. It uses a separate wheel so the gauge and vehicle stay at idle. Reapply throttle to return to driving. To export those previews, run `node tools/render-audio.cjs --recordings`.

**Turbo blend** now crossfades the complete simulated whistle, compressor air rush and flutter against their recorded counterparts. At 75% the recorded path has a gain of 0.924 and the synthetic path 0.383. These follow an equal-power curve. At 100% only the recorded spool and flutter remain in those layers. The engine, intake and wastegate have separate paths. **Simulation only** sets the mix to zero during driving. Fixed gain leaves the turbo blend active. The 48 kHz excerpts are embedded in the page. The app decodes them once when audio starts, with no network or media player dependency.

| Preset | Recording | Treatment |
| --- | --- | --- |
| Small | [Opel Astra Diesel 19CDTi Start Idle Rev Off.wav](https://freesound.org/people/digifishmusic/sounds/28641/) by digifishmusic, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | A 16.40–17.05 s excerpt filtered around the whistle, pitch-stabilized, converted to mono and crossfaded. Playback follows the selected whistle pitch. |
| Street | [audiwhistle.mp3](https://freesound.org/people/fredless/sounds/181165/) by fredless, CC0 | Air and whistle from an A4 1.8T pull at 10.53–11.61 s, with its lower band attenuated to favor the 5.73 kHz reference whistle. |
| Big | [Import car revs on Chassis Dyno with Turbo.wav](https://freesound.org/people/editboy23/sounds/496171/) by editboy23, CC0 | A climbing band at 21.93–22.65 s and a second band at 24.48–25.19 s. The main band follows the pitch control. The second band follows six times the shaft frequency. |
| Flutter | [Turbo Spooling and Blow Off.WAV](https://freesound.org/people/EwanPenman11/sounds/659544/) by EwanPenman11, CC0 | Seven 40 ms attacks cut separately. Frequency filtering reduces road noise and persistent engine tones. Each simulated pressure cycle selects and pitches one cut. |

Times refer to the source previews. All excerpts are filtered, levelled and dynamically resampled. Continuous loops are pitch-stabilized and crossfaded. Preserve the Small recording credit and license with mixes containing it. None of the recordings identifies a specific compressor wheel. The frequency assignments and size pairings are sound design choices. On parallel twins each shaft has independent playback.

In the 14 psi Big demo the throttle closes at 4 seconds. The first seven strong attacks peak approximately 13, 89, 137, 190, 251, 317 and 390 ms later. The last three cuts can repeat as the charge runs down. Getting back on the throttle rapidly fades the release. Run `node tools/render-audio.cjs --turbos --dry` for the same pull with the sample mix at zero.

## What changes with wheel size

A spinning compressor produces several kinds of sound at once. Shaft frequency in Hz is rpm divided by 60. Blade-pass frequency is that frequency times the number of main blades. The broad rush of air also depends on operating point, ducting and compressor cover. In one experiment a change to the cover reduced mid-flow noise in the 4–12 kHz band by up to about 12 dB at the inlet, while increasing it at some lower flows. [Ohio State compressor measurements](https://mae.osu.edu/sites/default/files/2021-12/J99.pdf#page=8) and [analysis of blade-pass and flow noise](https://mae.osu.edu/media/document/2024-01-09/physical-insight-whoosh-noise-turbocharger-compressors-using-computational-fluid-dynamics.pdf#page=2)

I used the speed contours on three Garrett maps to choose approximate shaft speeds near pressure ratio 1.95, about 14 psi gauge at sea level. The operating points differ by size. The audio model adjusts for estimated engine flow and the pressure head of each wheel.

| Setup | Flow used to read the map | Approximate reference speed | Map |
| --- | ---: | ---: | --- |
| Small | 20 lb/min | 137,000 rpm | [GBC22-350](https://www.garrettmotion.com/wp-content/uploads/2021/07/GBC-22-Comp-scaled.jpg) |
| Street | 27 lb/min | 123,000 rpm | [G25-550](https://www.garrettmotion.com/wp-content/uploads/2022/06/G25-550-Comp-Map-kg-sec-scaled.jpg) |
| Big | 40 lb/min | 95,000 rpm | [G35-900](https://www.garrettmotion.com/wp-content/uploads/2019/11/G30-900-35-900-Comp-Map-kg-sec-scaled.jpg) |

These are interpolated design targets. Revroom uses generic compressor families and a representative six-blade sound. It treats parallel twins as two smaller wheels, each with independent acceleration and phase. The displayed shaft speeds are sound model estimates. The engine and boost solver still determine performance.

## What happens on lift

When the throttle shuts, the wheel keeps spinning. With no bypass, the pressure in the charge tract can drive air back out through the compressor. As the pressure falls, the wheel builds it again. The connected volume and ducts influence this cycle. [GFB pressure trace](https://gfb.com.au/tech/tech-articles/11-the-truth-about-compressor-surge/) and [Dehner et al., SAE 2013-01-1886](https://saemobilus.sae.org/articles/instabilities-low-flow-range-a-turbocharger-compressor-2013-01-1886)

I measured seven peaks in the 3–5.3 kHz band in [EwanPenman11’s pass-by](https://freesound.org/people/EwanPenman11/sounds/659544/). On the preview, the peaks occur near 0.945, 0.999, 1.047, 1.098, 1.150, 1.197 and 1.248 seconds. The intervals range from 47 to 54 ms. A bright band drops from roughly 4.3 to 3.3 kHz across the train. The author calls the release a blow-off and gives no wheel or valve specifications. The pass-by supplied the release cuts and an estimate of timing. [Editboy23’s dyno recording](https://freesound.org/people/editboy23/sounds/496171/) also has a strong rising high-frequency band. Dyno noise and other sources make it unsuitable for inferring shaft speed.

Street uses the pass-by cadence. Small and Big assume different charge plumbing, with shorter and longer refill times respectively. Those are design choices. The release uses irregular pulses of filtered air. One resonance moves down across the whole sequence, and pressure loss weakens and spaces out the final pulses. The rotor coasts underneath. Blow-off gives a continuous vent and Recirc routes the release through a muffled return. The audio worklet blends the cuts into Flutter only. Blow-off and Recirc are synthesized.

## Checking pitch and exhaust balance

**Turbo pitch** defaults to +12 semitones. It shifts the main whistle and the spool recordings one octave up. The recorded lift attacks shift by one quarter of that interval, preserving the pressure cycle timing. The RPM gauge, simulated pressure and blade-pass tone still follow shaft speed. Named builds store pitch from 0 to +18 semitones.

These are dominant whistle peaks from the last 640 ms before lift in the 48 kHz stereo SR20DET renders. Both runs used 75% Turbo blend and Fixed gain. The analysis averages the two channels and uses a Welch power spectrum with 4,096-sample windows. These are mix measurements for this pull.

| Preset | Previous recording blend | Current default |
| --- | ---: | ---: |
| Small | 2.38 kHz | 4.76 kHz |
| Street | 2.05 kHz | 4.11 kHz |
| Big | 1.50 kHz | 3.02 kHz |

The unmuffled 2JZ was quieter than the SR20DET with the wastegate closed. Its exhaust now receives +5.3 dB with Fixed gain and +2.4 dB with automatic gain before limiting. The trim comes before the separate open wastegate and leaves turbo and backfire levels alone. In an unboosted 4,800 rpm free rev with Fixed gain and Exhaust only, the 2JZ measured −16.3 dBFS RMS and the SR20DET −16.7 dBFS RMS at the exterior microphone. The same check at idle measured −48.1 and −48.3 dBFS RMS respectively.

Use `node tools/render-audio.cjs --six` to hear the unmuffled 2JZ at idle, through a free rev and on overrun. Run `node tests/six-level.cjs` for the exhaust comparison. Run `node tests/turbo-samples.cjs`, `node tests/spool.cjs`, `node tests/flutter.cjs`, `node tests/turbo.cjs` and `node tests/effects.cjs` for the turbo and effects checks.
