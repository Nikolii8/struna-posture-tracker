# Stretch sensor resonance

KiCad simulation showing how the FDC2214 circuit on the main board detects stretching.

The stretch sensor is a capacitor. Together with the inductor L1 and the capacitor C6 it forms a resonant circuit. When the sensor stretches, its capacitance grows and the resonant frequency drops. The FDC2214 measures that frequency.

![Resonance diagram](stretch_sensor_resonance.png)

| Sensor | Sensor capacitance | Resonant frequency |
|---|---|---|
| Relaxed | 53 pF | 4.05 MHz |
| Stretched by 20% | 63.6 pF | 3.82 MHz |

## Schematic

![Schematic](stretch_sensor_schematic.png)

The two circuits are identical except for the sensor capacitance. L1 (18 µH) and C6 (33 pF) have the same values as on the main board. V1 sweeps from 3.5 to 4.4 MHz, and the 22k resistors connect it to the circuits.

## How to run it

1. Open `stretch_sensor.kicad_pro` in KiCad 9.
2. Open the schematic, then **Inspect → Simulator**.
3. Click **Run**. The curves and the peak frequencies appear automatically.

To try another value, change C2 or C4 in the schematic and run again.

## Limitations

- The sensor capacitance is calculated for a 100 x 20 x 1 mm silicone strip, not measured. It will be updated once the sensor is built.
- The capacitance of the traces and the cable is not included, so the real frequencies will be lower.

## Files

| File | Contents |
|---|---|
| `stretch_sensor.kicad_pro`, `.kicad_sch` | KiCad project and schematic |
| `stretch_sensor.wbk` | Simulator settings: plotted curves and peak measurements |
| `stretch_sensor_schematic.pdf`, `.png` | Schematic |
| `stretch_sensor_resonance.pdf`, `.png` | Resonance diagram |
